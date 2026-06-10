/* global Component, getCurrentPages, wx */

Component({
  data: {
    selected: 0,
    hidden: false,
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
      this.syncSelected();
    },
  },
  pageLifetimes: {
    show() {
      this.syncSelected();
    },
  },
  methods: {
    syncSelected() {
      const pages = getCurrentPages();
      const current = pages[pages.length - 1];
      const currentPath = current && current.route ? `/${current.route}` : '/pages/index/index';
      const selected = this.data.list.findIndex((item) => item.pagePath === currentPath);
      this.setData({ selected: selected >= 0 ? selected : 0, hidden: false });
    },
    switchTab(event) {
      const { index, path } = event.currentTarget.dataset;
      this.setData({ selected: index });
      wx.switchTab({ url: path });
    },
  },
});
