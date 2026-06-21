// 全局唯一 WebSocket 客户端(单例)。
//
// 设计:
//  - 全 App 只维持一条连接,跨页面复用(微信小程序单客户端最多 5 条连接,务必单例)。
//  - 鉴权:连接 URL 带 ?token=<JWT>(取自 store)。token 失效会被服务端关闭 → 触发重连(读最新 token)。
//  - 可靠性:指数退避重连 + 心跳(ping/pong),断线/假死自动恢复。
//  - 解耦:通过事件订阅(on/off)对外广播 message / notification / connected,页面按需消费。
//    "connected" 在每次(重)连成功时触发,供页面做一次"补拉",防止断线期间丢事件。
//
// 注意:本模块不直接刷新页面数据,只负责连接与事件分发;具体刷新由订阅方处理。
import { APP_CONFIG } from '@/config/app';
import { useAppStore } from '@/store/app';
import type { MessageItem } from '@/types/models';

export type WsServerEvent =
  | { type: 'message'; conversation_id: number; data?: MessageItem }
  | { type: 'notification' }
  | { type: 'pong' };

type WsEventName = 'message' | 'notification' | 'connected';
// eslint-disable-next-line no-unused-vars -- 函数类型别名的形参名是声明性的,base no-unused-vars 误报
type WsListener = (event: WsServerEvent) => void;

const HEARTBEAT_INTERVAL_MS = 25_000;
const PONG_TIMEOUT_MS = 10_000;
const MAX_BACKOFF_MS = 30_000;

let task: ReturnType<typeof uni.connectSocket> | null = null;
let status: 'closed' | 'connecting' | 'open' = 'closed';
let manualClosed = false;
let reconnectAttempts = 0;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let pongTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

const listeners: Record<WsEventName, Set<WsListener>> = {
  message: new Set(),
  notification: new Set(),
  connected: new Set(),
};

export function onWs(event: WsEventName, fn: WsListener): void {
  listeners[event].add(fn);
}

export function offWs(event: WsEventName, fn: WsListener): void {
  listeners[event].delete(fn);
}

function emitLocal(event: WsEventName, payload: WsServerEvent): void {
  for (const fn of listeners[event]) {
    try {
      fn(payload);
    } catch {
      // 订阅方异常不影响其他订阅者
    }
  }
}

export function isWsConnected(): boolean {
  return status === 'open';
}

function buildWsUrl(token: string): string {
  // https://host/api/v1 → wss://host/api/v1/ws ;(http→ws 兜底,本项目恒为 https)
  const base = APP_CONFIG.apiBaseUrl.replace(/^http/u, 'ws');
  return `${base}/ws?token=${encodeURIComponent(token)}`;
}

function clearTimers(): void {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (pongTimer !== null) {
    clearTimeout(pongTimer);
    pongTimer = null;
  }
}

function startHeartbeat(): void {
  clearTimers();
  heartbeatTimer = setInterval(() => {
    if (status !== 'open' || task === null) return;
    try {
      task.send({ data: JSON.stringify({ type: 'ping' }) });
    } catch {
      // 发送失败按断线处理
      forceReconnect();
      return;
    }
    // 一段时间内未收到 pong,视为假死 → 重连
    if (pongTimer !== null) clearTimeout(pongTimer);
    pongTimer = setTimeout(forceReconnect, PONG_TIMEOUT_MS);
  }, HEARTBEAT_INTERVAL_MS);
}

function handleRawMessage(raw: unknown): void {
  if (typeof raw !== 'string') return;
  let event: WsServerEvent;
  try {
    event = JSON.parse(raw) as WsServerEvent;
  } catch {
    return;
  }
  if (event.type === 'pong') {
    if (pongTimer !== null) {
      clearTimeout(pongTimer);
      pongTimer = null;
    }
    return;
  }
  if (event.type === 'message') {
    emitLocal('message', event);
  } else if (event.type === 'notification') {
    emitLocal('notification', event);
  }
}

function scheduleReconnect(): void {
  if (manualClosed) return;
  if (reconnectTimer !== null) return;
  const delay = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** reconnectAttempts);
  reconnectAttempts += 1;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    openConnection();
  }, delay);
}

function forceReconnect(): void {
  clearTimers();
  if (task !== null) {
    try {
      task.close({});
    } catch {
      // ignore
    }
    task = null;
  }
  status = 'closed';
  scheduleReconnect();
}

function openConnection(): void {
  const token = useAppStore().token;
  if (!token) {
    status = 'closed';
    return;
  }
  if (status === 'open' || status === 'connecting') return;
  status = 'connecting';
  manualClosed = false;

  const socket = uni.connectSocket({
    url: buildWsUrl(token),
    // 部分平台支持 header 传 token;query 已足够,这里保留 Authorization 兼容。
    header: { Authorization: `Bearer ${token}` },
    fail: () => {
      status = 'closed';
      scheduleReconnect();
    },
  });
  task = socket;

  socket.onOpen(() => {
    status = 'open';
    reconnectAttempts = 0;
    startHeartbeat();
    emitLocal('connected', { type: 'pong' }); // payload 不重要,仅作"已(重)连"信号
  });
  socket.onMessage((res) => {
    handleRawMessage(res.data);
  });
  socket.onClose(() => {
    clearTimers();
    task = null;
    status = 'closed';
    if (!manualClosed) scheduleReconnect();
  });
  socket.onError(() => {
    // 多数平台 onError 后会接 onClose;这里不重复调度,交给 onClose。
  });
}

/** 已登录则确保连接存在(幂等)。无 token 时不连。 */
export function ensureWsConnected(): void {
  if (!useAppStore().token) return;
  if (status === 'open' || status === 'connecting') return;
  reconnectAttempts = 0;
  openConnection();
}

/** 主动断开(登出时调用),停止重连。 */
export function closeWs(): void {
  manualClosed = true;
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  clearTimers();
  if (task !== null) {
    try {
      task.close({});
    } catch {
      // ignore
    }
    task = null;
  }
  status = 'closed';
  reconnectAttempts = 0;
}
