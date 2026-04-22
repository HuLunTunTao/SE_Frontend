import type { ItemFilter, ItemStatus, OrderStatus } from "@/types/models";

export const categoryOptions: string[] = [
  "教材",
  "数码",
  "日用",
  "服饰",
  "运动",
  "其他",
];

export const itemStatusLabelMap: Record<ItemStatus, string> = {
  on_sale: "在售",
  trading: "交易中",
  sold: "已售出",
  off_shelf: "已下架",
};

export const orderStatusLabelMap: Record<OrderStatus, string> = {
  pending: "待确认",
  trading: "交易中",
  completed: "已完成",
  closed: "已关闭",
};

export const defaultItemFilter: ItemFilter = {
  keyword: "",
  category: "",
  minPrice: null,
  maxPrice: null,
  sortBy: "latest",
  status: "all",
};
