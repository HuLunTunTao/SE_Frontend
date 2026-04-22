<template>
  <app-shell title="校园二手交易" subtitle="MVP 商品流与筛选">
    <view class="card">
      <view class="toolbar">
        <input
          v-model="form.keyword"
          class="input"
          placeholder="搜索商品名称或描述"
        />
        <picker :range="categoryRange" @change="handleCategoryChange">
          <view class="picker"> 分类：{{ form.category || "全部" }} </view>
        </picker>
      </view>
      <view class="toolbar">
        <picker :range="sortLabels" @change="handleSortChange">
          <view class="picker">排序：{{ sortLabel }}</view>
        </picker>
        <button class="button button--primary" size="mini" @click="applyFilter">
          筛选
        </button>
      </view>
    </view>

    <view class="quick-links">
      <button class="button" size="mini" @click="goTo('/pages/auth/login')">
        登录
      </button>
      <button class="button" size="mini" @click="goTo('/pages/seller/items')">
        我的商品
      </button>
      <button
        class="button"
        size="mini"
        @click="goTo('/pages/orders/list?role=buyer')"
      >
        我的订单
      </button>
      <button class="button" size="mini" @click="goTo('/pages/profile/index')">
        个人中心
      </button>
      <button
        class="button"
        size="mini"
        @click="goTo('/pages/admin/dashboard')"
      >
        管理端
      </button>
    </view>

    <view v-if="loading" class="loading">加载中...</view>
    <empty-state
      v-else-if="items.length === 0"
      title="暂无商品"
      description="先发布一件商品，再回来看看。"
    />
    <view v-else class="list">
      <view
        v-for="item in items"
        :key="item.item_id"
        class="card item-card"
        @click="goTo(`/pages/items/detail?id=${item.item_id}`)"
      >
        <image class="item-card__image" :src="item.cover" mode="aspectFill" />
        <view class="item-card__body">
          <view class="item-card__row">
            <text class="item-card__title">{{ item.name }}</text>
            <status-tag
              :label="itemStatusLabelMap[item.status]"
              :tone="item.status === 'on_sale' ? 'success' : 'warning'"
            />
          </view>
          <text class="item-card__meta">
            {{ item.category }} · {{ item.condition }} · {{ item.seller_name }}
          </text>
          <text class="item-card__price">{{ formatPrice(item.price) }}</text>
          <text class="item-card__meta">{{
            formatTimestamp(item.created_at)
          }}</text>
        </view>
      </view>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import AppShell from "@/components/app-shell.vue";
import EmptyState from "@/components/empty-state.vue";
import StatusTag from "@/components/status-tag.vue";
import { categoryOptions, itemStatusLabelMap } from "@/constants/options";
import { itemApi } from "@/services/mockApi";
import { useAppStore } from "@/store/app";
import type { ItemSummary } from "@/types/models";
import { formatPrice, formatTimestamp } from "@/utils/format";

const store = useAppStore();
const loading = ref(false);
const items = ref<ItemSummary[]>([]);
const categoryRange = ["全部", ...categoryOptions];
const sortLabels = ["最新发布", "价格升序", "价格降序"];
const form = reactive({
  keyword: store.itemFilter.keyword,
  category: store.itemFilter.category,
  sortBy: store.itemFilter.sortBy,
});

const sortLabel = computed(() => {
  if (form.sortBy === "price_asc") {
    return "价格升序";
  }
  if (form.sortBy === "price_desc") {
    return "价格降序";
  }
  return "最新发布";
});

const fetchItems = async (): Promise<void> => {
  loading.value = true;
  const response = await itemApi.getItems(store.itemFilter);
  items.value = response.data.list;
  loading.value = false;
};

const applyFilter = async (): Promise<void> => {
  store.itemFilter.keyword = form.keyword;
  store.itemFilter.category = form.category;
  store.itemFilter.sortBy = form.sortBy;
  await fetchItems();
};

const handleCategoryChange = (event: { detail: { value: string } }): void => {
  const index = Number(event.detail.value);
  form.category = index === 0 ? "" : categoryRange[index];
};

const handleSortChange = (event: { detail: { value: string } }): void => {
  const index = Number(event.detail.value);
  form.sortBy =
    index === 1 ? "price_asc" : index === 2 ? "price_desc" : "latest";
};

const goTo = (url: string): void => {
  void uni.navigateTo({ url });
};

onMounted(() => {
  void fetchItems();
});
</script>
