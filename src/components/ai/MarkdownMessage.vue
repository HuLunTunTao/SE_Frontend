<template>
  <view class="md-msg">
    <mp-html
      v-if="!renderFailed"
      :content="renderedHtml"
      :selectable="selectable"
      :tag-style="tagStyle"
      :preview-img="false"
      :show-img-menu="false"
      :copy-link="false"
      :scroll-table="true"
      @error="onMpHtmlError"
    />
    <text v-else class="md-fallback">{{ content }}</text>
    <!-- 打字光标：流式接收期间持续闪烁，流式结束或渲染失败时不显示。
         作为 mp-html 的兄弟节点，确保不依赖 mp-html 内部样式且在所有平台行为一致。 -->
    <text v-if="streaming && !renderFailed" class="md-cursor">▌</text>
  </view>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue';
import MpHtml from 'mp-html/dist/uni-app/components/mp-html/mp-html.vue';
import { marked } from 'marked';
import { useAllowedImagePrefixRef } from '@/services/runtime-config';

interface Props {
  content: string;
  streaming?: boolean;
  selectable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  streaming: false,
  selectable: true,
});

// 由 runtime-config 服务在 App.onLaunch 异步拉取，未就绪时返回硬编码 fallback。
// watch 该 ref 在配置异步到位后强制重新渲染，让历史消息也能正确解锁图片白名单。
const allowedImagePrefixRef = useAllowedImagePrefixRef();

// mp-html 在小程序端最终落到 rich-text/原生节点上，scoped 样式不一定能穿透。
// 标签样式集中放在这里，避免散落到页面里。
const tagStyle: Record<string, string> = {
  p: 'margin: 0 0 8px 0; line-height: 1.6;',
  ul: 'margin: 4px 0 8px 0; padding-left: 22px;',
  ol: 'margin: 4px 0 8px 0; padding-left: 22px;',
  li: 'margin: 2px 0; line-height: 1.6;',
  h1: 'font-size: 18px; font-weight: 600; margin: 8px 0;',
  h2: 'font-size: 17px; font-weight: 600; margin: 8px 0;',
  h3: 'font-size: 16px; font-weight: 600; margin: 8px 0;',
  h4: 'font-size: 15px; font-weight: 600; margin: 6px 0;',
  blockquote:
    'border-left: 3px solid #c4bfb5; padding-left: 10px; color: #736B61; margin: 6px 0;',
  code: 'background: #f3f1e8; padding: 1px 5px; border-radius: 3px; font-family: Menlo, Consolas, monospace; font-size: 13px;',
  pre: 'background: #f3f1e8; padding: 10px; border-radius: 4px; overflow-x: auto; margin: 8px 0; font-size: 13px; line-height: 1.5;',
  table: 'border-collapse: collapse; margin: 6px 0; max-width: 100%;',
  th: 'border: 1px solid #e5e0d6; padding: 4px 8px; background: #f3f1e8;',
  td: 'border: 1px solid #e5e0d6; padding: 4px 8px;',
  a: 'color: #00873C; text-decoration: underline;',
  img: 'max-width: 100%;',
};

const THROTTLE_MS = 150;
const renderedHtml = ref('');
const renderFailed = ref(false);
let pendingTimer: ReturnType<typeof setTimeout> | null = null;

function clearPendingTimer(): void {
  if (pendingTimer !== null) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
}

function hasUnclosedFence(text: string): boolean {
  const fences = text.match(/```/g);
  return (fences?.length ?? 0) % 2 === 1;
}

function sanitizeMarkdown(md: string): string {
  const allowedPrefix = allowedImagePrefixRef.value;
  // 拦截非 COS 白名单的 Markdown 图片：![alt](url) 与 ![alt](url "title")
  let safe = md.replace(
    /!\[([^\]]*)\]\(\s*(\S+?)(?:\s+"[^"]*")?\s*\)/g,
    (full: string, _alt: string, url: string): string => {
      if (typeof url === 'string' && url.startsWith(allowedPrefix)) return full;
      return '[图片已拦截]';
    },
  );
  // 流式中遇到未闭合代码围栏，临时补一个，避免 marked 把后续文本全部当代码块吞掉
  if (props.streaming && hasUnclosedFence(safe)) {
    safe = `${safe}\n\`\`\``;
  }
  return safe;
}

function renderNow(): void {
  try {
    const html = marked.parse(sanitizeMarkdown(props.content), {
      gfm: true,
      breaks: true,
      async: false,
    }) as string;
    renderedHtml.value = html;
    renderFailed.value = false;
  } catch {
    renderFailed.value = true;
  }
}

function scheduleRender(): void {
  if (pendingTimer !== null) return;
  pendingTimer = setTimeout(() => {
    pendingTimer = null;
    renderNow();
  }, THROTTLE_MS);
}

watch(
  (): string => props.content,
  (): void => {
    if (props.streaming) {
      scheduleRender();
    } else {
      clearPendingTimer();
      renderNow();
    }
  },
  { immediate: true },
);

watch(
  (): boolean => props.streaming,
  (now: boolean): void => {
    // 流式结束时立刻 flush 一次完整渲染，覆盖最后一段被节流压住的内容
    if (!now) {
      clearPendingTimer();
      renderNow();
    }
  },
);

watch(
  (): string => allowedImagePrefixRef.value,
  (): void => {
    // 运行时配置异步到位后，针对历史消息中曾被错误拦截的图片做一次补渲染
    clearPendingTimer();
    renderNow();
  },
);

onBeforeUnmount((): void => {
  clearPendingTimer();
});

function onMpHtmlError(): void {
  renderFailed.value = true;
}

// 显式持有引用以避免某些打包链路把 import 当未使用裁剪
void MpHtml;
</script>

<style scoped>
.md-msg {
  width: 100%;
  min-width: 0;
  word-break: break-word;
  overflow-wrap: break-word;
}

.md-fallback {
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: break-word;
  font-size: 14px;
  line-height: 1.5;
  color: #1c1c1c;
}

.md-cursor {
  display: inline-block;
  margin-top: 2px;
  font-size: 14px;
  font-weight: 600;
  color: #00873c;
  line-height: 1;
  animation: md-cursor-blink 1s steps(2, start) infinite;
}

@keyframes md-cursor-blink {
  to {
    opacity: 0;
  }
}
</style>
