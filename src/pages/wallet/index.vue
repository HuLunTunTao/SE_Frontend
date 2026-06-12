<template>
  <page-shell title="模拟钱包" subtitle="课程演示用模拟余额">
    <!-- 模拟声明 -->
    <view class="wallet-notice">
      <text class="wallet-notice__text">
        模拟钱包仅用于课程演示，不支持真实充值、提现、托管和清结算。
      </text>
    </view>

    <!-- 余额区 -->
    <view class="paper-panel">
      <text class="paper-section-title">账户余额</text>
      <view v-if="wallet" class="wallet-balance">
        <text class="wallet-balance__available">
          {{ formatPrice(wallet.available_balance) }}
        </text>
        <text class="wallet-balance__label">可用余额（模拟）</text>
      </view>
      <view v-else class="wallet-balance">
        <text class="wallet-balance__available wallet-balance__available--loading">--</text>
      </view>
      <view class="wallet-meta">
        <info-row label="冻结余额" :value="formatPrice(wallet?.frozen_balance ?? '0.00')" />
        <info-row label="账户状态" :value="wallet?.status === 'active' ? '正常' : '冻结'" />
      </view>
    </view>

    <!-- 流水区 -->
    <view class="paper-panel">
      <text class="paper-section-title">交易流水</text>

      <!-- 类型筛选 -->
      <segmented-control
        v-model="activeType"
        :options="typeOptions"
        class="tx-filter"
      />

      <!-- 加载中 -->
      <view v-if="loading" class="tx-loading">
        <text class="tx-loading__text">加载中...</text>
      </view>

      <!-- 空状态 -->
      <empty-state
        v-else-if="transactions.length === 0"
        :title="activeType ? '暂无此类交易记录' : '暂无交易流水'"
        :description="activeType ? '当前筛选条件下没有交易记录。' : '完成付款、结算或退款后将在此显示记录。'"
      />

      <!-- 流水列表 -->
      <scroll-view
        v-else
        class="tx-scroll"
        scroll-y
        @scrolltolower="loadMore"
      >
        <view
          v-for="tx in transactions"
          :key="tx.id"
          class="tx-card"
          :class="{ 'tx-card--link': tx.order_id !== null }"
          @tap="tx.order_id !== null ? goOrder(tx.order_id) : undefined"
        >
          <view class="tx-card__left">
            <text class="tx-card__icon">{{ txIcon(tx.type) }}</text>
            <view class="tx-card__info">
              <text class="tx-card__type">{{ txLabel(tx.type) }}</text>
              <text class="tx-card__reason">{{ tx.reason ?? '-' }}</text>
              <text class="tx-card__balance">交易后余额: {{ formatPrice(tx.balance_after) }}</text>
            </view>
          </view>
          <view class="tx-card__right">
            <text
              class="tx-card__amount"
              :class="txAmountClass(tx.type)"
            >
              {{ txAmountPrefix(tx.type) }}{{ formatPrice(tx.amount) }}
            </text>
            <text class="tx-card__time">{{ formatTimestamp(tx.created_at) }}</text>
          </view>
        </view>

        <!-- 加载更多状态 -->
        <view v-if="loadingMore" class="tx-load-more">
          <text class="tx-load-more__text">加载中...</text>
        </view>
        <view v-else-if="!hasMore" class="tx-load-more">
          <text class="tx-load-more__text tx-load-more__text--end">没有更多了</text>
        </view>
      </scroll-view>
    </view>
  </page-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import PageShell from '@/components/user/page-shell.vue';
import InfoRow from '@/components/user/info-row.vue';
import EmptyState from '@/components/empty-state.vue';
import SegmentedControl from '@/components/user/segmented-control.vue';
import { ensureVerifiedUser } from '@/services/authGuard';
import { orderApi } from '@/services/api';
import type { WalletBalance, WalletTransaction, WalletTransactionType } from '@/types/models';
import { formatPrice, formatTimestamp } from '@/utils/format';
import { navigate } from '@/services/router';

const wallet = ref<WalletBalance | null>(null);
const transactions = ref<WalletTransaction[]>([]);
const activeType = ref('');
const loading = ref(false);
const loadingMore = ref(false);
const currentPage = ref(1);
const totalPages = ref(1);
const pageSize = 20;

const typeOptions = [
  { label: '全部', value: '' },
  { label: '付款', value: 'payment_hold' },
  { label: '结算', value: 'settlement' },
  { label: '退款', value: 'refund' },
  { label: '调额', value: 'admin_adjust' },
];

const hasMore = computed(() => currentPage.value < totalPages.value);

const TX_ICONS: Record<WalletTransactionType, string> = {
  payment_hold: '💰',
  settlement: '📥',
  refund: '↩️',
  admin_adjust: '🔧',
};

const TX_LABELS: Record<WalletTransactionType, string> = {
  payment_hold: '模拟付款',
  settlement: '模拟结算',
  refund: '模拟退款',
  admin_adjust: '管理员调额',
};

function txIcon(type: string): string {
  return TX_ICONS[type as WalletTransactionType] ?? '📋';
}

function txLabel(type: string): string {
  return TX_LABELS[type as WalletTransactionType] ?? type;
}

/** 对当前用户而言，该类型的金额是收入还是支出 */
function txAmountPrefix(type: string): string {
  if (type === 'payment_hold') return '-';
  if (type === 'settlement' || type === 'refund') return '+';
  // admin_adjust: 简单按金额正负判断
  return '';
}

function txAmountClass(type: string): string {
  if (type === 'payment_hold') return 'tx-card__amount--out';
  if (type === 'settlement' || type === 'refund') return 'tx-card__amount--in';
  return '';
}

function goOrder(orderId: number): void {
  navigate(`/pages/orders/detail?id=${orderId}&role=buyer`);
}

async function fetchWallet(): Promise<void> {
  const [error, response] = await orderApi.getWallet();
  if (error) return;
  wallet.value = response.data;
}

async function fetchTransactions(reset: boolean): Promise<void> {
  if (reset) {
    loading.value = true;
    currentPage.value = 1;
    transactions.value = [];
  }
  const [error, response] = await orderApi.getWalletTransactions({
    type: activeType.value || undefined,
    page: currentPage.value,
    page_size: pageSize,
  });
  if (reset) loading.value = false;
  if (error) return;
  const { list, pagination } = response.data;
  transactions.value = reset ? list : [...transactions.value, ...list];
  totalPages.value = pagination.total_pages;
}

async function loadMore(): Promise<void> {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  currentPage.value++;
  await fetchTransactions(false);
  loadingMore.value = false;
}

// 切换类型筛选时重置列表
watch(activeType, () => {
  void fetchTransactions(true);
});

onMounted(() => {
  if (!ensureVerifiedUser(undefined, { replace: true })) return;
  void fetchWallet();
  void fetchTransactions(true);
});
</script>

<style scoped>
.wallet-notice {
  background: #e8f0f8;
  border: 1rpx solid #c8d8e8;
  border-radius: 6rpx;
  padding: 18rpx 24rpx;
  margin-bottom: 24rpx;
}

.wallet-notice__text {
  font-size: 24rpx;
  color: #0f4c81;
  line-height: 1.6;
}

.wallet-balance {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 32rpx 0;
  margin-bottom: 8rpx;
}

.wallet-balance__available {
  font-size: 56rpx;
  font-weight: 700;
  color: #1c1c1c;
  font-family: 'Songti SC', STSong, serif;
}

.wallet-balance__available--loading {
  color: #736b61;
}

.wallet-balance__label {
  font-size: 24rpx;
  color: #736b61;
  margin-top: 8rpx;
}

.wallet-meta {
  border-top: 1rpx solid #e5e0d6;
  padding-top: 4rpx;
}

.paper-panel {
  background: #fdfbf6;
  border: 2rpx solid #e5e0d6;
  border-radius: 8rpx;
  padding: 24rpx 28rpx;
  margin-bottom: 24rpx;
}

.paper-section-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #1c1c1c;
  display: block;
  margin-bottom: 16rpx;
}

/* ─── 交易流水 ─── */

.tx-filter {
  margin-bottom: 16rpx;
}

.tx-scroll {
  max-height: 800rpx;
}

.tx-loading {
  padding: 48rpx 0;
  text-align: center;
}

.tx-loading__text {
  font-size: 26rpx;
  color: #736b61;
}

.tx-card {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #e5e0d6;
}

.tx-card:last-child {
  border-bottom: none;
}

.tx-card--link:active {
  background: #f3f1e8;
  margin: 0 -28rpx;
  padding-left: 28rpx;
  padding-right: 28rpx;
}

.tx-card__left {
  display: flex;
  align-items: flex-start;
  flex: 1;
  min-width: 0;
}

.tx-card__icon {
  font-size: 32rpx;
  margin-right: 16rpx;
  margin-top: 2rpx;
}

.tx-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.tx-card__type {
  font-size: 28rpx;
  font-weight: 600;
  color: #1c1c1c;
}

.tx-card__reason {
  font-size: 24rpx;
  color: #736b61;
  margin-top: 4rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tx-card__balance {
  font-size: 22rpx;
  color: #9b8f80;
  margin-top: 4rpx;
}

.tx-card__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  margin-left: 16rpx;
}

.tx-card__amount {
  font-size: 28rpx;
  font-weight: 700;
  color: #1c1c1c;
}

.tx-card__amount--in {
  color: #00873c;
}

.tx-card__amount--out {
  color: #b3261e;
}

.tx-card__time {
  font-size: 22rpx;
  color: #736b61;
  margin-top: 4rpx;
}

.tx-load-more {
  padding: 24rpx 0;
  text-align: center;
}

.tx-load-more__text {
  font-size: 24rpx;
  color: #736b61;
}

.tx-load-more__text--end {
  color: #b8b0a4;
}
</style>
