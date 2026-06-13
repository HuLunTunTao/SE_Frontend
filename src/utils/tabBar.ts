/* global getApp */

type CustomTabBarData = {
  hidden?: boolean;
  selected?: number;
  unreadMessages?: number;
};

type CustomTabBarState = {
  hidden: boolean;
  instances: unknown[];
  selected: number;
};

const TAB_ROUTE_SELECTED: Record<string, number> = {
  '/pages/index/index': 0,
  '/pages/messages/index': 1,
  '/pages/seller/edit': 2,
  '/pages/orders/list': 3,
  '/pages/profile/index': 4,
};

const getCustomTabBarState = (): CustomTabBarState => {
  const app = getApp();
  let globalData = Reflect.get(app, 'globalData');
  if (typeof globalData !== 'object' || globalData === null) {
    globalData = {};
    Reflect.set(app, 'globalData', globalData);
  }

  let state = Reflect.get(globalData, 'customTabBarState');
  if (typeof state !== 'object' || state === null) {
    state = { selected: 0, hidden: false, instances: [] };
    Reflect.set(globalData, 'customTabBarState', state);
  }
  return state as CustomTabBarState;
};

const updateTabBarInstance = (instance: unknown, data: CustomTabBarData): void => {
  if (typeof instance !== 'object' || instance === null) {
    return;
  }
  const setData = Reflect.get(instance, 'setData');
  if (typeof setData === 'function') {
    Reflect.apply(setData, instance, [data]);
  }
};

const setCustomTabBarData = (data: CustomTabBarData): void => {
  const state = getCustomTabBarState();
  Object.assign(state, data);
  state.instances.forEach((instance) => {
    updateTabBarInstance(instance, data);
  });

  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { getTabBar?: () => unknown } | undefined;
  const tabBar = current?.getTabBar?.();
  updateTabBarInstance(tabBar, data);
};

export const setCustomTabBarSelected = (selected: number): void => {
  setCustomTabBarData({ selected, hidden: false });
};

export const setCustomTabBarHidden = (hidden: boolean): void => {
  setCustomTabBarData({ hidden });
};

export const setCustomTabBarSelectedByPath = (url: string): void => {
  const path = url.split('?')[0] ?? url;
  const selected = TAB_ROUTE_SELECTED[path];
  if (selected !== undefined) {
    setCustomTabBarSelected(selected);
  }
};

export const setCustomTabBarUnreadMessages = (unreadMessages: number): void => {
  setCustomTabBarData({ unreadMessages });
};
