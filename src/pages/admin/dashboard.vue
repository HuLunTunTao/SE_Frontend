<template>
  <admin-shell title="今日待办">
    <view v-if="loading" class="admin-loading">
      <text class="admin-loading__text">加载中...</text>
    </view>

    <view v-else class="dashboard">
      <!-- Date range -->
      <view class="dashboard__range card">
        <text class="dashboard__range-label">统计区间</text>
        <view class="dashboard__range-options">
          <view
            v-for="opt in rangeOptions"
            :key="opt.value"
            class="dashboard__range-opt"
            :class="{ 'dashboard__range-opt--active': selectedRange === opt.value }"
            @click="setRange(opt.value)"
          >
            <text class="dashboard__range-opt-text">{{ opt.label }}</text>
          </view>
        </view>
      </view>

      <!-- Overview stats -->
      <view v-if="overview" class="dashboard__stats">
        <admin-stat-card :value="overview.new_users" label="新增用户" />
        <admin-stat-card :value="overview.new_items" label="新增商品" />
        <admin-stat-card :value="overview.completed_orders" label="完成订单" />
        <admin-stat-card :value="formatPrice(overview.gmv)" label="GMV" />
      </view>

      <!-- Pending items -->
      <view class="dashboard__pending card">
        <text class="card__title">待处理事项</text>
        <view class="dashboard__pending-grid">
          <view class="dashboard__pending-item dashboard__pending-item--static">
            <text class="dashboard__pending-count">{{ pendingCounts.items }}</text>
            <text class="dashboard__pending-label">待审核商品</text>
            <text class="dashboard__pending-status">待接入</text>
          </view>
          <view class="dashboard__pending-item dashboard__pending-item--static">
            <text class="dashboard__pending-count">{{ pendingCounts.appeals }}</text>
            <text class="dashboard__pending-label">待处理申诉</text>
            <text class="dashboard__pending-status">待接入</text>
          </view>
          <view class="dashboard__pending-item dashboard__pending-item--static">
            <text class="dashboard__pending-count">{{ pendingCounts.reports }}</text>
            <text class="dashboard__pending-label">待处理举报</text>
            <text class="dashboard__pending-status">待接入</text>
          </view>
          <view class="dashboard__pending-item dashboard__pending-item--static">
            <text class="dashboard__pending-count">{{ pendingCounts.disputedOrders }}</text>
            <text class="dashboard__pending-label">争议订单</text>
            <text class="dashboard__pending-status">待接入</text>
          </view>
        </view>
      </view>

      <!-- Quick links -- replaced with status blocks -->
      <view class="dashboard__quick-links card">
        <text class="card__title">管理功能</text>
        <view class="dashboard__links-grid">
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">商品审核</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">用户检索</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">申诉与争议</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">操作日志</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">管理员</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">统计分析</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
          <view class="dashboard__link-item dashboard__link-item--pending">
            <text class="dashboard__link-label">系统设置</text>
            <text class="dashboard__link-status">待接入</text>
          </view>
        </view>
      </view>

      <!-- Recent logs -->
      <view class="dashboard__logs card">
        <view class="card__header">
          <text class="card__title">最近操作日志</text>
          <text class="card__more card__more--pending">查看全部（待接入）</text>
        </view>
        <admin-empty-state v-if="recentLogs.length === 0" message="暂无操作记录" />
        <view v-for="log in recentLogs" :key="log.log_id" class="dashboard__log-row">
          <view class="dashboard__log-main">
            <text class="dashboard__log-op">{{ log.operation }}</text>
            <text class="dashboard__log-target">{{ log.target_type }} #{{ log.target_id }}</text>
          </view>
          <text class="dashboard__log-time">{{ formatTimestamp(log.created_at) }}</text>
        </view>
      </view>
    </view>
  </admin-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import AdminShell from '@/components/admin/admin-shell.vue';
import AdminStatCard from '@/components/admin/admin-stat-card.vue';
import AdminEmptyState from '@/components/admin/admin-empty-state.vue';
import { adminApi } from '@/services/api';
import { ensureAdmin } from '@/services/router';
import { restoreAdminSession } from '@/store/app';
import type { AdminOperationLog, AdminOverview } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';

const loading = ref(true);
const overview = ref<AdminOverview | null>(null);
const recentLogs = ref<AdminOperationLog[]>([]);
const pendingCounts = ref({
  items: 0,
  appeals: 0,
  reports: 0,
  disputedOrders: 0,
});
const selectedRange = ref('30d');

const rangeOptions = [
  { label: '近7天', value: '7d' },
  { label: '近30天', value: '30d' },
  { label: '近90天', value: '90d' },
];

const getRangeTimestamps = (): { start_date: number; end_date: number } => {
  const now = Math.floor(Date.now() / 1000);
  const days = selectedRange.value === '7d' ? 7 : selectedRange.value === '90d' ? 90 : 30;
  return { start_date: now - days * 86400, end_date: now };
};

const setRange = async (value: string): Promise<void> => {
  selectedRange.value = value;
  await loadOverview();
};

const loadDashboard = async (): Promise<void> => {
  loading.value = true;
  try {
    const range = getRangeTimestamps();
    const [overviewRes, itemsRes, appealsRes, reportsRes, ordersRes, logsRes] = await Promise.all([
      adminApi.getOverview(range),
      adminApi.getItems({ status: 'pending_review', page_size: 1 }),
      adminApi.getAppeals({ status: 'pending', page_size: 1 }),
      adminApi.getReports({ status: 'pending', page_size: 1 }),
      adminApi.getOrders({ status: 'disputed', page_size: 1 }),
      adminApi.getOperationLogs({ page_size: 5 }),
    ]);
    overview.value = overviewRes.data;
    pendingCounts.value = {
      items: itemsRes.data.pagination.total,
      appeals: appealsRes.data.pagination.total,
      reports: reportsRes.data.pagination.total,
      disputedOrders: ordersRes.data.pagination.total,
    };
    recentLogs.value = logsRes.data.list;
  } catch {
    // Silently handle errors -- pages without data still render
  } finally {
    loading.value = false;
  }
};

const loadOverview = async (): Promise<void> => {
  try {
    const range = getRangeTimestamps();
    const res = await adminApi.getOverview(range);
    overview.value = res.data;
  } catch {
    // Keep previous overview on error
  }
};

onMounted(() => {
  restoreAdminSession();
  if (!ensureAdmin(undefined, { replace: true })) return;
  void loadDashboard();
});
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.admin-loading {
  display: flex;
  justify-content: center;
  padding: 48px 0;
}

.admin-loading__text {
  font-size: 14px;
  color: #736b61;
}

.card {
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 14px 14px;
}

.card__title {
  font-size: 15px;
  font-weight: 600;
  color: #1c1c1c;
  font-family:
    Songti SC,
    STSong,
    serif;
  display: block;
  margin-bottom: 10px;
}

.card__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.card__header .card__title {
  margin-bottom: 0;
}

.card__more {
  font-size: 12px;
  color: #00873c;
}

.card__more--pending {
  color: #a2622a;
  cursor: default;
}

.dashboard__range {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dashboard__range-label {
  font-size: 13px;
  color: #3b352e;
  font-weight: 500;
}

.dashboard__range-options {
  display: flex;
  gap: 6px;
}

.dashboard__range-opt {
  padding: 4px 10px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  background: #fff;
}

.dashboard__range-opt--active {
  background: #e8f3ec;
  border-color: #00873c;
}

.dashboard__range-opt-text {
  font-size: 12px;
  color: #3b352e;
}

.dashboard__range-opt--active .dashboard__range-opt-text {
  color: #00873c;
  font-weight: 600;
}

.dashboard__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.dashboard__pending-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.dashboard__pending-item {
  padding: 12px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dashboard__pending-count {
  font-size: 20px;
  font-weight: 700;
  color: #a2622a;
}

.dashboard__pending-label {
  font-size: 12px;
  color: #3b352e;
}

.dashboard__pending-arrow {
  font-size: 11px;
  color: #00873c;
  margin-top: 2px;
}

.dashboard__pending-item--static {
  cursor: default;
}

.dashboard__pending-status {
  font-size: 11px;
  color: #a2622a;
  margin-top: 2px;
}

.dashboard__links-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.dashboard__link-item {
  padding: 12px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dashboard__link-item--pending {
  cursor: default;
  background: #fdfbf6;
}

.dashboard__link-label {
  font-size: 13px;
  color: #3b352e;
}

.dashboard__link-status {
  font-size: 11px;
  color: #a2622a;
}

.dashboard__links-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dashboard__log-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f3f1e8;
}

.dashboard__log-row:last-child {
  border-bottom: none;
}

.dashboard__log-main {
  display: flex;
  gap: 8px;
  align-items: center;
}

.dashboard__log-op {
  font-size: 13px;
  color: #1c1c1c;
}

.dashboard__log-target {
  font-size: 11px;
  color: #736b61;
  background: #f3f1e8;
  padding: 1px 6px;
  border-radius: 3px;
}

.dashboard__log-time {
  font-size: 11px;
  color: #736b61;
}
</style>
