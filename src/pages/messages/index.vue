<template>
  <page-shell title="消息" subtitle="交易提醒与会话" is-tab-page>
    <empty-state title="暂无消息" description="会话和通知将在后续版本中显示。" />
  </page-shell>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app';
import { onMounted } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import { ensureLoggedIn } from '@/services/authGuard';
import { setCustomTabBarSelected } from '@/utils/tabBar';

onShow(() => {
  setCustomTabBarSelected(1);
});

onMounted(() => {
  ensureLoggedIn(undefined, { replace: true });
});
</script>
