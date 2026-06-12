<template>
  <admin-shell title="用户钱包管理">
    <!-- 加载中 -->
    <view v-if="loadingUser" class="wallet-status">
      <text class="wallet-status__text">加载中...</text>
    </view>

    <template v-else>
      <!-- 用户信息 -->
      <view class="card">
        <text class="card__title">用户信息</text>
        <view class="info-rows">
          <view class="info-row">
            <text class="info-row__label">用户 ID</text>
            <text class="info-row__value">{{ userId }}</text>
          </view>
          <view class="info-row">
            <text class="info-row__label">昵称</text>
            <text class="info-row__value">{{ userNickname }}</text>
          </view>
          <view class="info-row">
            <text class="info-row__label">账户状态</text>
            <text class="info-row__value">{{ userStatusLabel }}</text>
          </view>
        </view>
      </view>

      <!-- 余额展示 -->
      <view class="card">
        <text class="card__title">模拟钱包余额</text>
        <view class="balance-display">
          <text class="balance-display__amount">¥{{ walletBalance }}</text>
          <text class="balance-display__label">可用余额（模拟）</text>
          <text class="balance-display__frozen">冻结: ¥{{ frozenBalance }}</text>
        </view>
      </view>

      <!-- 余额调整 -->
      <view class="card">
        <text class="card__title">余额调整</text>
        <view class="adjust-form">
          <view class="adjust-form__field">
            <text class="adjust-form__label">调整金额（元）</text>
            <input
              v-model="adjustAmount"
              class="adjust-form__input"
              type="text"
              placeholder="如 100.00"
              placeholder-style="color:#b8b0a4"
            />
          </view>
          <view class="adjust-form__field">
            <text class="adjust-form__label">调整原因</text>
            <input
              v-model="adjustReason"
              class="adjust-form__input"
              type="text"
              placeholder="课程演示调额原因"
              placeholder-style="color:#b8b0a4"
            />
          </view>
          <button class="adjust-form__btn" :disabled="!canAdjust" @click="showConfirm = true">
            确认调整
          </button>
        </view>
        <view class="wallet-notice">
          <text class="wallet-notice__text"> ⚠ 仅用于课程演示，不代表真实充值或提现。 </text>
        </view>
      </view>

      <!-- 交易流水 -->
      <view class="card">
        <text class="card__title">交易流水</text>
        <admin-filter-bar v-model="filterType" :segments="filterSegments" class="tx-filter" />
        <admin-data-list
          :items="transactions"
          :loading="loadingTx"
          :loading-more="loadingMore"
          :error="txError"
          :has-more="hasMore"
          empty-message="暂无交易流水"
          @retry="fetchTransactions(true)"
          @load-more="loadMore"
        >
          <template #items="{ items }">
            <view
              v-for="tx in items"
              :key="(tx as AdminWalletTransaction).transaction_id"
              class="tx-item"
            >
              <view class="tx-item__left">
                <text class="tx-item__type">{{
                  txTypeLabel((tx as AdminWalletTransaction).type)
                }}</text>
                <text class="tx-item__reason">{{
                  (tx as AdminWalletTransaction).reason ?? '-'
                }}</text>
                <text class="tx-item__meta">
                  余额: ¥{{ (tx as AdminWalletTransaction).balance_after }}
                  <text v-if="(tx as AdminWalletTransaction).order_id !== null">
                    | 订单 #{{ (tx as AdminWalletTransaction).order_id }}
                  </text>
                </text>
              </view>
              <view class="tx-item__right">
                <text
                  class="tx-item__amount"
                  :class="txAmountClass((tx as AdminWalletTransaction).type)"
                >
                  {{ txAmountSign((tx as AdminWalletTransaction).type) }}¥{{
                    (tx as AdminWalletTransaction).amount
                  }}
                </text>
                <text class="tx-item__time">{{
                  formatTimestamp((tx as AdminWalletTransaction).created_at)
                }}</text>
              </view>
            </view>
          </template>
        </admin-data-list>
      </view>
    </template>

    <!-- 调额确认弹窗 -->
    <admin-confirm-sheet
      :visible="showConfirm"
      title="确认调整余额"
      :message="`将用户 #${userId} 余额调整 ${adjustAmount} 元，原因: ${adjustReason || '(未填写)'}`"
      @confirm="doAdjust"
      @cancel="showConfirm = false"
    />
  </admin-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AdminShell from '@/components/admin/admin-shell.vue';
import AdminDataList from '@/components/admin/admin-data-list.vue';
import AdminFilterBar from '@/components/admin/admin-filter-bar.vue';
import AdminConfirmSheet from '@/components/admin/admin-confirm-sheet.vue';
import { adminApi } from '@/services/api';
import { ensureAdmin } from '@/services/authGuard';
import { formatTimestamp } from '@/utils/format';
import type { AdminWalletTransaction } from '@/types/models';

const userId = ref(0);
const userNickname = ref('');
const userStatus = ref('');
const walletBalance = ref('0.00');
const frozenBalance = ref('0.00');
const loadingUser = ref(true);

const adjustAmount = ref('');
const adjustReason = ref('');
const showConfirm = ref(false);

const transactions = ref<AdminWalletTransaction[]>([]);
const filterType = ref('');
const loadingTx = ref(false);
const loadingMore = ref(false);
const txError = ref('');
const currentPage = ref(1);
const totalPages = ref(1);
const pageSize = 20;

const filterSegments = [
  { label: '全部', value: '' },
  { label: '付款', value: 'payment_hold' },
  { label: '结算', value: 'settlement' },
  { label: '退款', value: 'refund' },
  { label: '调额', value: 'admin_adjust' },
];

const hasMore = computed(() => currentPage.value < totalPages.value);
const canAdjust = computed(
  () => adjustAmount.value.trim() !== '' && adjustReason.value.trim() !== '',
);
const userStatusLabel = computed(() => (userStatus.value === 'active' ? '正常' : userStatus.value));

const TX_LABELS: Record<string, string> = {
  payment_hold: '模拟付款',
  settlement: '模拟结算',
  refund: '模拟退款',
  admin_adjust: '管理员调额',
};

function txTypeLabel(type: string): string {
  return TX_LABELS[type] ?? type;
}

function txAmountSign(type: string): string {
  if (type === 'payment_hold') return '-';
  if (type === 'settlement' || type === 'refund') return '+';
  return '';
}

function txAmountClass(type: string): string {
  if (type === 'payment_hold') return 'tx-item__amount--out';
  if (type === 'settlement' || type === 'refund') return 'tx-item__amount--in';
  return '';
}

async function fetchUser(): Promise<void> {
  loadingUser.value = true;
  try {
    const resp = await adminApi.getUserDetail(userId.value);
    userNickname.value = resp.data.nickname ?? `用户 #${userId.value}`;
    userStatus.value = resp.data.status;
  } catch {
    userNickname.value = `用户 #${userId.value}`;
  }
  try {
    const resp = await adminApi.getUserWallet(userId.value);
    walletBalance.value = resp.data.available_balance;
    frozenBalance.value = resp.data.frozen_balance;
  } catch {
    // wallet might not exist, keep defaults
  }
  loadingUser.value = false;
}

async function fetchTransactions(reset: boolean): Promise<void> {
  if (reset) {
    loadingTx.value = true;
    currentPage.value = 1;
    transactions.value = [];
    txError.value = '';
  }
  try {
    const resp = await adminApi.getUserWalletTransactions(userId.value, {
      type: filterType.value || undefined,
      page: currentPage.value,
      page_size: pageSize,
    });
    const { list, pagination } = resp.data;
    transactions.value = reset ? list : [...transactions.value, ...list];
    totalPages.value = pagination.total_pages;
  } catch {
    txError.value = '加载失败';
  }
  loadingTx.value = false;
  loadingMore.value = false;
}

async function loadMore(): Promise<void> {
  if (loadingMore.value || !hasMore.value) return;
  loadingMore.value = true;
  currentPage.value++;
  await fetchTransactions(false);
}

async function doAdjust(): Promise<void> {
  showConfirm.value = false;
  try {
    await adminApi.adjustWallet(userId.value, {
      amount: adjustAmount.value,
      reason: adjustReason.value,
    });
    adjustAmount.value = '';
    adjustReason.value = '';
    // Refresh balance and transactions
    await fetchUser();
    await fetchTransactions(true);
  } catch {
    // error handling
  }
}

onMounted(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options =
    (currentPage as unknown as Record<string, unknown>).options ??
    (currentPage as unknown as Record<string, unknown>).$page?.options ??
    {};
  const rawUserId = (options as Record<string, string>).user_id;
  if (rawUserId) {
    userId.value = Number(rawUserId);
  }

  if (!ensureAdmin(undefined, { replace: true })) return;
  if (userId.value) {
    void fetchUser();
    void fetchTransactions(true);
  }
});
</script>

<style scoped>
.card {
  background: #fdfbf6;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 14px;
  margin-bottom: 12px;
}

.card__title {
  font-size: 15px;
  font-weight: 600;
  color: #1c1c1c;
  font-family: 'Songti SC', STSong, serif;
  display: block;
  margin-bottom: 10px;
}

.wallet-status {
  padding: 32px 16px;
  text-align: center;
}

.wallet-status__text {
  font-size: 14px;
  color: #736b61;
}

/* ─── info rows ─── */

.info-rows {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.info-row {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #e5e0d6;
}

.info-row:last-child {
  border-bottom: none;
}

.info-row__label {
  font-size: 13px;
  color: #736b61;
}

.info-row__value {
  font-size: 13px;
  color: #1c1c1c;
}

/* ─── balance display ─── */

.balance-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 16px 0;
}

.balance-display__amount {
  font-size: 36px;
  font-weight: 700;
  color: #1c1c1c;
  font-family: 'Songti SC', STSong, serif;
}

.balance-display__label {
  font-size: 12px;
  color: #736b61;
  margin-top: 4px;
}

.balance-display__frozen {
  font-size: 12px;
  color: #736b61;
  margin-top: 8px;
}

/* ─── adjust form ─── */

.adjust-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.adjust-form__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.adjust-form__label {
  font-size: 13px;
  color: #3b352e;
}

.adjust-form__input {
  height: 36px;
  border: 1px solid #e5e0d6;
  border-radius: 4px;
  padding: 0 10px;
  font-size: 14px;
  background: #fdfbf6;
  color: #1c1c1c;
}

.adjust-form__btn {
  height: 40px;
  background: #00873c;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 600;
}

.adjust-form__btn[disabled] {
  background: #c8d8c0;
  color: #ffffff;
}

.wallet-notice {
  background: #e8f0f8;
  border: 1px solid #c8d8e8;
  border-radius: 4px;
  padding: 8px 12px;
  margin-top: 10px;
}

.wallet-notice__text {
  font-size: 12px;
  color: #0f4c81;
}

/* ─── transactions ─── */

.tx-filter {
  margin-bottom: 8px;
}

.tx-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 10px 0;
  border-bottom: 1px solid #e5e0d6;
}

.tx-item:last-child {
  border-bottom: none;
}

.tx-item__left {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.tx-item__type {
  font-size: 13px;
  font-weight: 600;
  color: #1c1c1c;
}

.tx-item__reason {
  font-size: 12px;
  color: #736b61;
  margin-top: 2px;
}

.tx-item__meta {
  font-size: 11px;
  color: #9b8f80;
  margin-top: 2px;
}

.tx-item__right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  margin-left: 12px;
}

.tx-item__amount {
  font-size: 14px;
  font-weight: 700;
  color: #1c1c1c;
}

.tx-item__amount--in {
  color: #00873c;
}

.tx-item__amount--out {
  color: #b3261e;
}

.tx-item__time {
  font-size: 11px;
  color: #736b61;
  margin-top: 2px;
}
</style>
