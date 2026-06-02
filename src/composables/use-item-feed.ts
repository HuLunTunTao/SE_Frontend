import { computed, ref, type ComputedRef, type Ref } from 'vue';
import { api } from '@/services/apiProvider';
import type { ItemFilter, ItemSummary } from '@/types/models';

type FeedItem = ItemSummary & {
  render_id: string;
};

type UseItemFeedOptions = {
  pageSize?: number;
  filter?: Ref<ItemFilter> | ComputedRef<ItemFilter>;
};

const DEFAULT_PAGE_SIZE = 8;

export const useItemFeed = (options: UseItemFeedOptions = {}) => {
  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
  const loading = ref(false);
  const baseItems = ref<ItemSummary[]>([]);
  const feedItems = ref<FeedItem[]>([]);
  const currentPage = ref(0);

  const activeFilter = computed<ItemFilter>(() => {
    if (!options.filter) {
      return {
        keyword: '',
        category: '',
        minPrice: null,
        maxPrice: null,
        sortBy: 'latest',
        status: 'all',
      };
    }
    return options.filter.value;
  });

  const decoratedItems = computed(() => {
    const filter = activeFilter.value;
    const keyword = filter.keyword.trim();
    return baseItems.value.filter((item) => {
      const keywordMatched =
        keyword.length === 0 ||
        item.name.includes(keyword) ||
        item.category.includes(keyword) ||
        item.seller_name.includes(keyword);
      const categoryMatched = filter.category.length === 0 || item.category === filter.category;
      return keywordMatched && categoryMatched;
    });
  });

  const leftColumnItems = computed(() => feedItems.value.filter((_, index) => index % 2 === 0));
  const rightColumnItems = computed(() => feedItems.value.filter((_, index) => index % 2 === 1));

  const resetFeed = (): void => {
    feedItems.value = [];
    currentPage.value = 0;
  };

  const appendNextScreen = (): void => {
    if (decoratedItems.value.length === 0) {
      feedItems.value = [];
      return;
    }
    const nextPage = currentPage.value + 1;
    const nextItems = Array.from({ length: pageSize }, (_, index) => {
      const sourceIndex = (currentPage.value * pageSize + index) % decoratedItems.value.length;
      const source = decoratedItems.value[sourceIndex] ?? decoratedItems.value[0];
      return {
        ...source,
        render_id: `${source.item_id}_${nextPage}_${index}`,
      };
    });
    feedItems.value = [...feedItems.value, ...nextItems];
    currentPage.value = nextPage;
  };

  const applyFilter = (): void => {
    resetFeed();
    appendNextScreen();
  };

  const fetchBaseItems = async (): Promise<void> => {
    loading.value = true;
    const filter = activeFilter.value;
    const params = {
      category: filter.category || undefined,
      keyword: filter.keyword || undefined,
      min_price: filter.minPrice ?? undefined,
      max_price: filter.maxPrice ?? undefined,
      sort: filter.sortBy,
      page_size: pageSize,
    };
    const data = await api.item.getItems(params);
    baseItems.value = data.list;
    resetFeed();
    appendNextScreen();
    loading.value = false;
  };

  return {
    loading,
    feedItems,
    leftColumnItems,
    rightColumnItems,
    fetchBaseItems,
    appendNextScreen,
    applyFilter,
  };
};
