<template>
  <app-shell title="商品编辑" subtitle="发布和维护在售商品">
    <view class="card form">
      <input v-model="form.name" class="input" placeholder="商品名称" />
      <picker :range="categoryOptions" @change="handleCategoryChange">
        <view class="picker">分类：{{ form.category || "请选择" }}</view>
      </picker>
      <input
        v-model="form.condition"
        class="input"
        placeholder="成色，如 9成新"
      />
      <input
        v-model="priceInput"
        class="input"
        type="number"
        placeholder="价格"
      />
      <textarea
        v-model="form.description"
        class="textarea"
        placeholder="描述商品亮点"
      />
      <input
        v-model="imageInput"
        class="input"
        placeholder="图片 URL，留空将使用默认图"
      />
      <button class="button button--primary" @click="handleSubmit">
        {{ form.item_id ? "保存修改" : "发布商品" }}
      </button>
    </view>
  </app-shell>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import AppShell from "@/components/app-shell.vue";
import { categoryOptions } from "@/constants/options";
import { itemApi } from "@/services/mockApi";
import { showToast } from "@/store/app";
import type { ItemForm, ItemId } from "@/types/models";

const form = reactive<ItemForm>({
  name: "",
  category: categoryOptions[0],
  condition: "",
  price: 0,
  description: "",
  images: [],
});
const priceInput = ref("0");
const imageInput = ref("");

const getItemId = (): ItemId | null => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as {
    options?: Record<string, string>;
  };
  return current.options?.id ? (current.options.id as ItemId) : null;
};

const handleCategoryChange = (event: { detail: { value: string } }): void => {
  form.category = categoryOptions[Number(event.detail.value)];
};

const hydrateForm = async (itemId: ItemId): Promise<void> => {
  const response = await itemApi.getItemDetail(itemId);
  form.item_id = response.data.item_id;
  form.name = response.data.name;
  form.category = response.data.category;
  form.condition = response.data.condition;
  form.price = response.data.price;
  form.description = response.data.description;
  form.images = [...response.data.images];
  priceInput.value = `${response.data.price}`;
  imageInput.value = response.data.images[0] ?? "";
};

const handleSubmit = async (): Promise<void> => {
  form.price = Number(priceInput.value || "0");
  form.images = imageInput.value ? [imageInput.value] : [];
  await itemApi.saveItem(form);
  showToast(form.item_id ? "商品已更新" : "商品已发布");
  void uni.navigateBack();
};

onMounted(() => {
  const itemId = getItemId();
  if (itemId) {
    void hydrateForm(itemId);
  }
});
</script>
