/* global Component, getApp, wx */

const getTabBarState = () => {
  const app = getApp();
  app.globalData = app.globalData || {};
  app.globalData.customTabBarState = app.globalData.customTabBarState || {
    selected: 0,
    hidden: false,
    unreadMessages: 0,
    instances: [],
  };
  return app.globalData.customTabBarState;
};

const syncTabBarInstances = (data) => {
  const state = getTabBarState();
  Object.assign(state, data);
  state.instances.forEach((instance) => {
    instance.setData(data);
  });
};

// Tab key → requires login (home is public)
const AUTH_REQUIRED = new Set(['messages', 'publish', 'orders', 'profile']);

Component({
  data: {
    selected: 0,
    hidden: false,
    unreadMessages: 0,
    list: [
      { key: 'home', pagePath: '/pages/index/index', text: '首页' },
      { key: 'messages', pagePath: '/pages/messages/index', text: '消息' },
      { key: 'publish', pagePath: '/pages/seller/edit', text: '发布' },
      { key: 'orders', pagePath: '/pages/orders/list', text: '订单' },
      { key: 'profile', pagePath: '/pages/profile/index', text: '我的' },
    ],
  },
  lifetimes: {
    attached() {
      const state = getTabBarState();
      if (!state.instances.includes(this)) {
        state.instances.push(this);
      }
      this.setData({ selected: state.selected, hidden: state.hidden, unreadMessages: state.unreadMessages ?? 0 });
    },
    detached() {
      const state = getTabBarState();
      state.instances = state.instances.filter((instance) => instance !== this);
    },
  },
  pageLifetimes: {
    show() {
      const state = getTabBarState();
      this.setData({ selected: state.selected, hidden: state.hidden, unreadMessages: state.unreadMessages ?? 0 });
    },
  },
  methods: {
    switchTab(event) {
      const { index, path, key } = event.currentTarget.dataset;

      // Auth guard: check login state before switching to protected tabs
      if (AUTH_REQUIRED.has(key)) {
        const app = getApp();
        if (!app?.globalData?.checkIsLoggedIn?.()) {
          wx.showToast({ title: '请先登录', icon: 'none', duration: 1800 });
          wx.redirectTo({
            url: `/pages/auth/login?redirect=${encodeURIComponent(path)}`,
          });
          return;
        }
      }

      syncTabBarInstances({ selected: index, hidden: false });
      wx.switchTab({ url: path });
    },
  },
});
