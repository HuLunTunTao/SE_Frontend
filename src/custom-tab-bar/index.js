/* global Component, wx */

Component({
  data: {
    selected: -1,
    hidden: false,
    list: [
      { key: 'home', pagePath: '/pages/index/index', text: '首页' },
      { key: 'messages', pagePath: '/pages/messages/index', text: '消息' },
      { key: 'publish', pagePath: '/pages/seller/edit', text: '发布' },
      { key: 'orders', pagePath: '/pages/orders/list', text: '订单' },
      { key: 'profile', pagePath: '/pages/profile/index', text: '我的' },
    ],
  },
  methods: {
    switchTab(event) {
      const { index, path } = event.currentTarget.dataset;
      this.setData({ selected: index });
      wx.switchTab({ url: path });
    },
  },
});
