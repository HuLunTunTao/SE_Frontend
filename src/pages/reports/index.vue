<template>
  <page-shell title="举报和申诉" subtitle="商品举报与订单申诉">
    <!-- Tab 切换 -->
    <view class="tab-bar">
      <view
        class="tab-bar__item"
        :class="{ 'tab-bar__item--active': activeTab === 'reports' }"
        @click="switchTab('reports')"
      >
        <text class="tab-bar__text">商品举报</text>
      </view>
      <view
        class="tab-bar__item"
        :class="{ 'tab-bar__item--active': activeTab === 'disputes' }"
        @click="switchTab('disputes')"
      >
        <text class="tab-bar__text">订单申诉</text>
      </view>
    </view>

    <!-- Tab: 商品举报 -->
    <view v-if="activeTab === 'reports'" class="tab-content">
      <view v-if="loadingReports" class="loading-msg">
        <text class="loading-msg__text">加载中...</text>
      </view>
      <empty-state
        v-else-if="!loadingReports && reports.length === 0"
        title="暂无举报记录"
        description="您在商品详情页提交的举报会显示在这里"
      />
      <view v-else class="report-list">
        <view v-for="r in reports" :key="r.report_id" class="report-card">
          <view class="report-card__header">
            <view
              class="report-card__status"
              :class="`report-card__status--${statusToneMap[r.status]}`"
            >
              <text class="report-card__status-text">{{ statusLabelMap[r.status] }}</text>
            </view>
            <text class="report-card__type">{{
              reportTypeLabelMap[r.report_type ?? 'other']
            }}</text>
          </view>
          <text
            class="report-card__name report-card__name--link"
            @click="goToItemDetail(r.item_id)"
            >{{ r.item_name }}</text
          >
          <text class="report-card__reason">{{ r.reason }}</text>
          <text class="report-card__time">{{ formatTimestamp(r.created_at) }}</text>
        </view>
      </view>
      <view v-if="hasMoreReports" class="load-more" @click="loadMoreReports">
        <text class="load-more__text">加载更多</text>
      </view>
      <view v-if="!hasMoreReports && reports.length > 0" class="load-end">
        <text class="load-end__text">没有更多了</text>
      </view>
    </view>

    <!-- Tab: 订单申诉 -->
    <view v-if="activeTab === 'disputes'" class="tab-content">
      <view v-if="loadingDisputes" class="loading-msg">
        <text class="loading-msg__text">加载中...</text>
      </view>
      <empty-state
        v-else-if="!loadingDisputes && disputeOrders.length === 0"
        title="暂无申诉记录"
        description="您在订单详情页发起的争议会显示在这里"
      />
      <view v-else class="report-list">
        <view
          v-for="order in disputeOrders"
          :key="order.order_id"
          class="report-card"
          @click="goToOrderDetail(order.order_id, order.role)"
        >
          <view class="report-card__header">
            <view class="report-card__status report-card__status--warning">
              <text class="report-card__status-text">争议中</text>
            </view>
            <text class="report-card__type">订单 #{{ order.order_id }}</text>
          </view>
          <text class="report-card__name">{{ order.item_name }}</text>
          <text class="report-card__reason"> 订单状态: 争议中 </text>
          <view class="report-card__footer">
            <text class="report-card__time">{{ formatTimestamp(order.created_at) }}</text>
            <text class="report-card__arrow">›</text>
          </view>
        </view>
      </view>
      <view v-if="hasMoreDisputes" class="load-more" @click="loadMoreDisputes">
        <text class="load-more__text">加载更多</text>
      </view>
      <view v-if="!hasMoreDisputes && disputeOrders.length > 0" class="load-end">
        <text class="load-end__text">没有更多了</text>
      </view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { usePullDownRefresh } from '@/utils/usePullDownRefresh';
import PageShell from '@/components/user/page-shell.vue';
import EmptyState from '@/components/empty-state.vue';
import { reportApi } from '@/services/api';
import { orderApi } from '@/services/api';
import { ensureLoggedIn } from '@/services/authGuard';
import { navigate } from '@/services/router';
import { formatTimestamp } from '@/utils/format';
import type { MyReport, OrderSummary, ReportStatus, ReportType } from '@/types/models';

const activeTab = ref<'reports' | 'disputes'>('reports');

const reports = ref<MyReport[]>([]);
const loadingReports = ref(false);
const reportPage = ref(1);
const reportTotalPages = ref(1);
const hasMoreReports = ref(false);

const disputeOrders = ref<OrderSummary[]>([]);
const loadingDisputes = ref(false);
const disputePage = ref(1);
const disputeTotalPages = ref(1);
const hasMoreDisputes = ref(false);

const reportTypeLabelMap: Record<ReportType, string> = {
  fraud: '欺诈/虚假信息',
  prohibited: '违禁品',
  counterfeit: '假冒商品',
  inappropriate: '不当内容',
  other: '其他',
};

const statusLabelMap: Record<ReportStatus, string> = {
  pending: '待处理',
  accepted: '已受理',
  rejected: '已驳回',
};

const statusToneMap: Record<ReportStatus, string> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'danger',
};

function switchTab(tab: 'reports' | 'disputes'): void {
  activeTab.value = tab;
  if (tab === 'reports' && reports.value.length === 0 && !loadingReports.value) {
    void fetchReports(true);
  }
  if (tab === 'disputes' && disputeOrders.value.length === 0 && !loadingDisputes.value) {
    void fetchDisputes(true);
  }
}

// ─── 商品举报 ──────────────────────────────────────────────────────

async function fetchReports(reset: boolean): Promise<void> {
  if (reset) {
    loadingReports.value = true;
    reportPage.value = 1;
  }
  try {
    const resp = await reportApi.getMyReports({
      page: reportPage.value,
      page_size: 20,
    });
    const { list, pagination } = resp.data;
    reports.value = reset ? list : [...reports.value, ...list];
    reportTotalPages.value = pagination.total_pages;
    hasMoreReports.value = reportPage.value < pagination.total_pages;
  } catch {
    if (reset) reports.value = [];
  }
  loadingReports.value = false;
}

async function loadMoreReports(): Promise<void> {
  if (!hasMoreReports.value) return;
  reportPage.value++;
  await fetchReports(false);
}

// ─── 订单申诉 ──────────────────────────────────────────────────────

async function fetchDisputes(reset: boolean): Promise<void> {
  if (reset) {
    loadingDisputes.value = true;
    disputePage.value = 1;
  }
  try {
    // 分别拉取买家和卖家的争议订单
    const [buyerResp, sellerResp] = await Promise.all([
      orderApi.getOrders('buyer', { status: 'disputed', page: disputePage.value, page_size: 20 }),
      orderApi.getOrders('seller', { status: 'disputed', page: disputePage.value, page_size: 20 }),
    ]);
    const all = [...buyerResp.data.list, ...sellerResp.data.list];
    disputeOrders.value = reset ? all : [...disputeOrders.value, ...all];
    // 简化分页: 使用较大的一方
    const maxPages = Math.max(
      buyerResp.data.pagination.total_pages,
      sellerResp.data.pagination.total_pages,
    );
    disputeTotalPages.value = maxPages;
    hasMoreDisputes.value = disputePage.value < maxPages;
  } catch {
    if (reset) disputeOrders.value = [];
  }
  loadingDisputes.value = false;
}

async function loadMoreDisputes(): Promise<void> {
  if (!hasMoreDisputes.value) return;
  disputePage.value++;
  await fetchDisputes(false);
}

// ─── 导航 ──────────────────────────────────────────────────────────

function goToItemDetail(itemId: string): void {
  navigate(`/pages/items/detail?id=${encodeURIComponent(String(itemId))}`);
}

function goToOrderDetail(orderId: string, role: string): void {
  navigate(
    `/pages/orders/detail?id=${encodeURIComponent(String(orderId))}&role=${encodeURIComponent(role)}`,
  );
}

usePullDownRefresh(() =>
  activeTab.value === 'reports' ? fetchReports(true) : fetchDisputes(true),
);

onMounted(() => {
  if (!ensureLoggedIn()) return;
  void fetchReports(true);
});
</script>

<style scoped>
/* ─── Tab Bar ─── */
.tab-bar {
  display: flex;
  border-bottom: 2px solid #e5e0d6;
  margin-bottom: 14px;
}

.tab-bar__item {
  flex: 1;
  padding: 12px 0;
  text-align: center;
  border-bottom: 2px solid transparent;
  margin-bottom: -2px;
}

.tab-bar__item--active {
  border-bottom-color: #00873c;
}

.tab-bar__text {
  font-size: 14px;
  color: #736b61;
}

.tab-bar__item--active .tab-bar__text {
  color: #00873c;
  font-weight: 600;
}

.tab-content {
  min-height: 200px;
}

/* ─── Loading ─── */
.loading-msg {
  padding: 32px 0;
  text-align: center;
}

.loading-msg__text {
  font-size: 13px;
  color: #736b61;
}

/* ─── Report Cards ─── */
.report-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.report-card {
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 12px 14px;
}

.report-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.report-card__status {
  padding: 2px 8px;
  border-radius: 3px;
}

.report-card__status--warning {
  background: #fcf3d9;
}

.report-card__status--success {
  background: #e0f2e0;
}

.report-card__status--danger {
  background: #fce4e4;
}

.report-card__status-text {
  font-size: 11px;
  font-weight: 600;
}

.report-card__status--warning .report-card__status-text {
  color: #a2622a;
}

.report-card__status--success .report-card__status-text {
  color: #00873c;
}

.report-card__status--danger .report-card__status-text {
  color: #b3261e;
}

.report-card__type {
  font-size: 12px;
  color: #736b61;
}

.report-card__name {
  font-size: 14px;
  font-weight: 600;
  color: #1c1c1c;
  display: block;
  margin-bottom: 4px;
}

.report-card__name--link {
  color: #00873c;
}

.report-card__name--link:active {
  opacity: 0.7;
}

.report-card__reason {
  font-size: 13px;
  color: #3b352e;
  display: block;
  margin-bottom: 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.report-card__footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.report-card__time {
  font-size: 11px;
  color: #9b8f80;
}

.report-card__arrow {
  font-size: 18px;
  color: #b8b0a4;
}

/* ─── Load More ─── */
.load-more {
  padding: 16px 0;
  text-align: center;
}

.load-more__text {
  font-size: 13px;
  color: #00873c;
}

.load-end {
  padding: 16px 0;
  text-align: center;
}

.load-end__text {
  font-size: 12px;
  color: #9b8f80;
}
</style>
