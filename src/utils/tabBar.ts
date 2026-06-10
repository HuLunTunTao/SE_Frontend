type CustomTabBarData = {
  hidden?: boolean;
  selected?: number;
};

const setCustomTabBarData = (data: CustomTabBarData): void => {
  const pages = getCurrentPages();
  const current = pages[pages.length - 1] as { getTabBar?: () => unknown } | undefined;
  const tabBar = current?.getTabBar?.();
  if (typeof tabBar !== 'object' || tabBar === null) {
    return;
  }

  const setData = Reflect.get(tabBar, 'setData');
  if (typeof setData === 'function') {
    Reflect.apply(setData, tabBar, [data]);
  }
};

export const setCustomTabBarSelected = (selected: number): void => {
  setCustomTabBarData({ selected, hidden: false });
};

export const setCustomTabBarHidden = (hidden: boolean): void => {
  setCustomTabBarData({ hidden });
};
