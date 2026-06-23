// AI 流式客户端 —— UTF-8 增量解码 + NDJSON 解析
//
// 微信小程序：uni.request({ enableChunked: true, responseType: 'arraybuffer' })
// H5：fetch() + ReadableStream.getReader()
// 其他平台：降级非流式

import { useAppStore } from '@/store/app';
import { APP_CONFIG } from '@/config/app';

interface WechatRequestTask {
  onChunkReceived(cb: (res: { data: ArrayBuffer }) => void): void;
  abort(): void;
}

// ─── 事件类型 ────────────────────────────────────────────────────────────

export interface StreamRunStart {
  seq: number;
  type: 'run_start';
  run_id: number;
  assistant_message_id: number;
}

export interface StreamPhase {
  seq: number;
  type: 'phase';
  phase: string;
}

export interface StreamContentDelta {
  seq: number;
  type: 'content_delta';
  delta: string;
}

export interface StreamItemCards {
  seq: number;
  type: 'item_cards';
  items: Array<{ item_id: number; name: string; price: string; cover_image: string | null }>;
}

export interface StreamDone {
  seq: number;
  type: 'done';
  content_markdown: string;
  status: string;
}

export interface StreamError {
  seq: number;
  type: 'error';
  code: string;
  recoverable: boolean;
}

export interface StreamHeartbeat {
  seq: number;
  type: 'heartbeat';
}

export type StreamEvent =
  | StreamRunStart
  | StreamPhase
  | StreamContentDelta
  | StreamItemCards
  | StreamDone
  | StreamError
  | StreamHeartbeat;

// ─── 回调 ────────────────────────────────────────────────────────────────

export interface StreamCallbacks {
  onRunStart?: (e: StreamRunStart) => void;
  onPhase?: (e: StreamPhase) => void;
  onContentDelta?: (e: StreamContentDelta) => void;
  onItemCards?: (e: StreamItemCards) => void;
  onDone?: (e: StreamDone) => void;
  onError?: (e: StreamError) => void;
  onFallback?: () => void;
}

// ─── 公开 API ────────────────────────────────────────────────────────────

export function requestAiStream(
  conversationId: number,
  content: string,
  requestKey: string,
  callbacks: StreamCallbacks,
): { abort: () => void } {
  const store = useAppStore();

  // uni-app 条件编译:实际构建时每个平台只保留一个 #ifdef 分支,各 return 并非真正不可达;
  // eslint 看的是未裁剪源码,会误报 no-unreachable,故在本块内关闭该规则。
  /* eslint-disable no-unreachable */
  // #ifdef MP-WEIXIN
  return requestWechatStream(conversationId, content, requestKey, store.token, callbacks);
  // #endif

  // #ifdef H5
  return requestH5Stream(conversationId, content, requestKey, store.token, callbacks);
  // #endif

  // 其他平台降级
  callbacks.onFallback?.();
  return { abort: () => {} };
  /* eslint-enable no-unreachable */
}

// ─── 微信小程序流式 ──────────────────────────────────────────────────────

function requestWechatStream(
  conversationId: number,
  content: string,
  requestKey: string,
  token: string,
  callbacks: StreamCallbacks,
): { abort: () => void } {
  const parser = createNdjsonParser(callbacks);
  const decoder = createUtf8Decoder();

  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  let receivedAnyChunk = false;

  const rawTask = uni.request({
    url: `${getBaseUrl()}/user/ai/conversations/${conversationId}/messages/stream`,
    method: 'POST',
    header: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    data: { content, request_key: requestKey },
    // WeChat 特有选项
    ...({ enableChunked: true, responseType: 'arraybuffer' } as Record<string, unknown>),
    timeout: 40000,
    success: () => { /* handled by onChunkReceived */ },
    fail: () => {
      callbacks.onFallback?.();
    },
  });

  const task = rawTask as unknown as WechatRequestTask;
  task.onChunkReceived((res: { data: ArrayBuffer }) => {
    if (fallbackTimer !== null) clearTimeout(fallbackTimer);
    receivedAnyChunk = true;
    const text = decoder.decode(new Uint8Array(res.data));
    parser.feed(text);
  });

  // 5 秒无 chunk → 降级
  fallbackTimer = setTimeout(() => {
    if (!receivedAnyChunk) {
      task.abort();
      callbacks.onFallback?.();
    }
  }, 5000);

  return {
    abort: () => {
      if (fallbackTimer !== null) clearTimeout(fallbackTimer);
      task.abort();
    },
  };
}

// ─── H5 流式 ─────────────────────────────────────────────────────────────

function requestH5Stream(
  conversationId: number,
  content: string,
  requestKey: string,
  token: string,
  callbacks: StreamCallbacks,
): { abort: () => void } {
  const parser = createNdjsonParser(callbacks);
  const decoder = createUtf8Decoder();
  const controller = new AbortController();

  void (async () => {
    try {
      const response = await fetch(
        `${getBaseUrl()}/user/ai/conversations/${conversationId}/messages/stream`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ content, request_key: requestKey }),
          signal: controller.signal,
        },
      );

      if (!response.ok || response.body === null) {
        callbacks.onFallback?.();
        return;
      }

      const reader = response.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        parser.feed(text);
      }
    } catch {
      callbacks.onFallback?.();
    }
  })();

  return { abort: () => controller.abort() };
}

// ─── NDJSON 解析器 ───────────────────────────────────────────────────────

function createNdjsonParser(callbacks: StreamCallbacks) {
  let buffer = '';
  let lastSeq = 0;

  return {
    feed(text: string): void {
      buffer += text;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (line.trim().length === 0) continue;
        if (line.length > 256 * 1024) {
          callbacks.onError?.({ seq: 0, type: 'error', code: 'invalid_stream_event', recoverable: true });
          return;
        }

        try {
          const event: { type: string; seq: number; [k: string]: unknown } = JSON.parse(line);
          if (event.seq <= lastSeq) continue;
          lastSeq = event.seq;

          switch (event.type) {
            case 'run_start':
              callbacks.onRunStart?.(event as unknown as StreamRunStart);
              break;
            case 'phase':
              callbacks.onPhase?.(event as unknown as StreamPhase);
              break;
            case 'content_delta':
              callbacks.onContentDelta?.(event as unknown as StreamContentDelta);
              break;
            case 'item_cards':
              callbacks.onItemCards?.(event as unknown as StreamItemCards);
              break;
            case 'done':
              callbacks.onDone?.(event as unknown as StreamDone);
              break;
            case 'error':
              callbacks.onError?.(event as unknown as StreamError);
              break;
            case 'heartbeat':
              break;
          }
        } catch {
          // 跳过解析失败的行
        }
      }
    },
  };
}

// ─── UTF-8 增量解码器 ────────────────────────────────────────────────────

function createUtf8Decoder() {
  // 优先使用运行时 TextDecoder（streaming 模式）
  if (typeof TextDecoder !== 'undefined') {
    const td = new TextDecoder('utf-8', { fatal: false });
    return {
      decode(chunk: Uint8Array): string {
        return td.decode(chunk, { stream: true });
      },
    };
  }

  // 纯 TypeScript 降级
  let pending: number[] = [];
  return {
    decode(chunk: Uint8Array): string {
      const bytes = [...pending, ...Array.from(chunk)];
      let result = '';
      let i = 0;
      while (i < bytes.length) {
        const b = bytes[i]!;
        let cp: number;
        let len: number;
        if (b < 0x80) { cp = b; len = 1; }
        else if (b < 0xe0) { cp = ((b & 0x1f) << 6) | (bytes[i + 1]! & 0x3f); len = 2; }
        else if (b < 0xf0) { cp = ((b & 0x0f) << 12) | ((bytes[i + 1]! & 0x3f) << 6) | (bytes[i + 2]! & 0x3f); len = 3; }
        else { cp = ((b & 0x07) << 18) | ((bytes[i + 1]! & 0x3f) << 12) | ((bytes[i + 2]! & 0x3f) << 6) | (bytes[i + 3]! & 0x3f); len = 4; }
        if (i + len > bytes.length) { pending = bytes.slice(i); break; }
        result += String.fromCodePoint(cp);
        i += len;
        pending = [];
      }
      return result;
    },
  };
}

// ─── 辅助 ────────────────────────────────────────────────────────────────

function getBaseUrl(): string {
  return (APP_CONFIG as { apiBaseUrl: string }).apiBaseUrl ?? '';
}
