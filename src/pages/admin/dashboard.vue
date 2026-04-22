<template>
  <app-shell title="管理端" subtitle="用户治理、商品审核、订单关闭">
    <view v-if="!admin" class="card form">
      <input v-model="username" class="input" placeholder="管理员账号" />
      <input v-model="password" class="input" password placeholder="密码" />
      <button class="button button--primary" @click="handleLogin">
        管理员登录
      </button>
    </view>

    <view v-else>
      <view class="card">
        <text class="section-title">欢迎，{{ admin.username }}</text>
        <text class="hint"
          >最近登录：{{ formatTimestamp(admin.last_login_at) }}</text
        >
        <view class="quick-links quick-links--compact">
          <button class="button" size="mini" @click="handleLogout">
            退出登录
          </button>
        </view>
      </view>

      <view v-if="overview" class="overview-grid">
        <view class="card stat-card">
          <text class="stat-card__value">{{ overview.new_users }}</text>
          <text class="stat-card__label">用户数</text>
        </view>
        <view class="card stat-card">
          <text class="stat-card__value">{{ overview.new_items }}</text>
          <text class="stat-card__label">商品数</text>
        </view>
        <view class="card stat-card">
          <text class="stat-card__value">{{ overview.completed_orders }}</text>
          <text class="stat-card__label">完成订单</text>
        </view>
        <view class="card stat-card">
          <text class="stat-card__value">{{ formatPrice(overview.gmv) }}</text>
          <text class="stat-card__label">GMV</text>
        </view>
      </view>

      <view class="quick-links">
        <button class="button" size="mini" @click="tab = 'users'">
          用户治理
        </button>
        <button class="button" size="mini" @click="tab = 'items'">
          商品治理
        </button>
        <button class="button" size="mini" @click="tab = 'orders'">
          订单治理
        </button>
      </view>

      <view v-if="tab === 'users'" class="list">
        <view v-for="user in users" :key="user.user_id" class="card">
          <view class="item-card__row">
            <text class="item-card__title">{{ user.username }}</text>
            <status-tag
              :label="user.status === 'active' ? '正常' : '封禁'"
              :tone="user.status === 'active' ? 'success' : 'danger'"
            />
          </view>
          <text class="item-card__meta">{{
            formatTimestamp(user.created_at)
          }}</text>
          <view class="quick-links quick-links--compact">
            <button
              class="button"
              size="mini"
              @click="handleToggleUser(user.user_id, user.status)"
            >
              {{ user.status === "active" ? "封禁" : "解封" }}
            </button>
            <button
              class="button"
              size="mini"
              @click="viewPunishments(user.user_id)"
            >
              处罚记录
            </button>
          </view>
        </view>
      </view>

      <view v-if="tab === 'items'" class="list">
        <view v-for="item in adminItems" :key="item.item_id" class="card">
          <view class="item-card__row">
            <text class="item-card__title">{{ item.name }}</text>
            <status-tag
              :label="item.review_status"
              :tone="
                item.review_status === 'approved'
                  ? 'success'
                  : item.review_status === 'rejected'
                    ? 'danger'
                    : 'warning'
              "
            />
          </view>
          <text class="item-card__meta">
            {{ item.category }} · {{ formatPrice(item.price) }}
          </text>
          <view class="quick-links quick-links--compact">
            <button
              class="button"
              size="mini"
              @click="handleReview(item.item_id, 'approve')"
            >
              通过
            </button>
            <button
              class="button"
              size="mini"
              @click="handleReview(item.item_id, 'reject')"
            >
              拒绝
            </button>
            <button
              class="button"
              size="mini"
              @click="handleOffShelf(item.item_id)"
            >
              下架
            </button>
            <button
              class="button"
              size="mini"
              @click="handleRestore(item.item_id)"
            >
              恢复
            </button>
          </view>
        </view>
      </view>

      <view v-if="tab === 'orders'" class="list">
        <view v-for="entry in adminOrders" :key="entry.order_id" class="card">
          <view class="item-card__row">
            <text class="item-card__title">{{ entry.item_name }}</text>
            <status-tag
              :label="orderStatusLabelMap[entry.status]"
              :tone="
                entry.status === 'completed'
                  ? 'success'
                  : entry.status === 'closed'
                    ? 'danger'
                    : 'warning'
              "
            />
          </view>
          <text class="item-card__meta">{{ formatPrice(entry.price) }}</text>
          <button
            class="button"
            size="mini"
            @click="handleCloseOrder(entry.order_id)"
          >
            关闭订单
          </button>
        </view>
      </view>

      <view v-if="punishments.length > 0" class="card">
        <text class="section-title">处罚记录</text>
        <view
          v-for="record in punishments"
          :key="record.punishment_id"
          class="list-row"
        >
          <text>{{ record.reason }}</text>
          <text>{{ record.duration }} 天</text>
        </view>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import AppShell from "@/components/app-shell.vue";
import StatusTag from "@/components/status-tag.vue";
import { orderStatusLabelMap } from "@/constants/options";
import { adminApi } from "@/services/mockApi";
import { setAdminSession, showToast, useAppStore } from "@/store/app";
import type {
  AdminItemSummary,
  AdminOrderSummary,
  AdminOverview,
  AdminProfile,
  AdminPunishment,
  AdminUserSummary,
  ItemId,
  OrderId,
  UserStatus,
} from "@/types/models";
import { formatPrice, formatTimestamp } from "@/utils/format";

const store = useAppStore();
const admin = ref<AdminProfile | null>(store.admin);
const overview = ref<AdminOverview | null>(null);
const users = ref<AdminUserSummary[]>([]);
const adminItems = ref<AdminItemSummary[]>([]);
const adminOrders = ref<AdminOrderSummary[]>([]);
const punishments = ref<AdminPunishment[]>([]);
const username = ref("admin");
const password = ref("password");
const tab = ref<"users" | "items" | "orders">("users");

const fetchDashboard = async (): Promise<void> => {
  const [overviewResponse, usersResponse, itemsResponse, ordersResponse] =
    await Promise.all([
      adminApi.getOverview(),
      adminApi.getUsers(),
      adminApi.getItems(),
      adminApi.getOrders(),
    ]);
  overview.value = overviewResponse.data;
  users.value = usersResponse.data.list;
  adminItems.value = itemsResponse.data.list;
  adminOrders.value = ordersResponse.data.list;
};

const handleLogin = async (): Promise<void> => {
  const response = await adminApi.login(username.value, password.value);
  setAdminSession({
    admin: response.data.profile,
    token: response.data.jwt,
  });
  admin.value = response.data.profile;
  showToast("管理员登录成功");
  await fetchDashboard();
};

const handleToggleUser = async (
  userId: string,
  status: UserStatus,
): Promise<void> => {
  await adminApi.setUserStatus(
    userId,
    status === "active" ? "banned" : "active",
  );
  showToast(status === "active" ? "用户已封禁" : "用户已解封");
  await fetchDashboard();
};

const viewPunishments = async (userId: string): Promise<void> => {
  const response = await adminApi.getPunishments(userId);
  punishments.value = response.data.list;
};

const handleReview = async (
  itemId: ItemId,
  action: "approve" | "reject",
): Promise<void> => {
  await adminApi.reviewItem(itemId, action);
  showToast(action === "approve" ? "审核已通过" : "商品已拒绝");
  await fetchDashboard();
};

const handleOffShelf = async (itemId: ItemId): Promise<void> => {
  await adminApi.offShelfItem(itemId);
  showToast("商品已下架");
  await fetchDashboard();
};

const handleRestore = async (itemId: ItemId): Promise<void> => {
  await adminApi.restoreItem(itemId);
  showToast("商品已恢复");
  await fetchDashboard();
};

const handleCloseOrder = async (orderId: OrderId): Promise<void> => {
  await adminApi.closeOrder(orderId);
  showToast("订单已关闭");
  await fetchDashboard();
};

const handleLogout = (): void => {
  admin.value = null;
  store.admin = null;
  store.adminToken = "";
  overview.value = null;
  users.value = [];
  adminItems.value = [];
  adminOrders.value = [];
  punishments.value = [];
  showToast("管理员已退出");
};

onMounted(() => {
  if (admin.value) {
    void fetchDashboard();
  }
});
</script>
