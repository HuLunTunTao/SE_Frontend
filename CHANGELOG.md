# Changelog

## [1.1.0] - 2026-04-18

### 细化迭代：功能完善与加分项实现

#### 交互体验优化
- **首页** (`pages/index`)：新增下拉刷新、上拉加载更多、空状态提示
- **分类页** (`pages/category`)：新增下拉刷新、滚动底部自动加载更多
- **搜索页** (`pages/search`)：新增下拉刷新、上拉加载更多

#### 核心功能补充
- **我的发布** (`pages/my-goods/my-goods`)
  - 展示当前用户发布的所有商品
  - 支持按状态筛选：全部 / 出售中 / 已售出 / 已下架
  - 支持编辑、下架、重新上架、删除操作
  - 所有操作带二次确认弹窗，防止误操作
- **编辑商品** (`pages/goods-edit/goods-edit`)
  - 复用发布表单结构，支持修改商品全部字段
  - 支持图片增删替换
- **修改密码** (`pages/change-password/change-password`)
  - 原密码验证 + 新密码 + 确认密码三重校验
  - 密码长度至少 6 位
  - 修改成功后自动退出并跳转登录页

#### 管理员后台（加分项）
- **管理后台首页** (`pages/admin/admin`)
  - 管理员专属入口（仅 `role === 'admin'` 可见）
  - 核心指标看板：注册用户数、商品总数、订单总数、今日新增商品数
  - 快捷入口：用户管理、商品管理、数据统计
- **数据统计报表** (`pages/statistics/statistics`)
  - 时间维度切换：今日 / 本周 / 本月 / 全部
  - 核心指标卡片：新增商品、成交数量、活跃用户、总浏览量
  - 热门商品类别 TOP5 排行榜（可视化进度条）
  - 近 7 天交易趋势图（可视化柱状图）

#### AI 智能辅助（加分项）
- **AI 助手** (`pages/ai-assist/ai-assist`)
  - **标题优化**：输入原始标题，AI 生成 3 种风格的吸睛标题（含 emoji、卖点标签）
  - **描述生成**：输入关键词，AI 自动生成结构化商品描述（含成色说明、入手渠道、转让原因、交易方式、价格说明）
  - 支持一键复制生成结果到剪贴板

#### API 层扩展
- `api/goods.ts`
  - 新增 `getMyGoods()`：获取当前用户发布的商品列表
  - 新增 `updateGoods(id, data)`：更新商品信息
  - 新增 `updateGoodsStatus(id, status)`：修改商品上下架状态
- `api/admin.ts`（新增文件）
  - 新增 `getDashboardStats()`：获取管理后台仪表盘数据
- `api/statistics.ts`（新增文件）
  - 新增 `getStatistics(range)`：按时间范围获取统计数据
- `api/ai.ts`（新增文件）
  - 新增 `optimizeTitle(title)`：AI 优化商品标题
  - 新增 `generateDescription(keyword)`：AI 生成商品描述
- `api/user.ts`
  - 新增 `getUsers()`：获取用户列表（供管理员使用）

#### 个人中心重构
- 新增功能入口：我的发布、修改密码、AI 助手
- 新增管理员专属入口：管理后台、数据统计（仅管理员角色可见）
- 实时展示「我卖的」商品数量

---

## [1.0.0] - 2026-04-18

### 初始版本：基础框架 + MVP 核心功能

#### 项目搭建
- 初始化 Vue 3 + TypeScript + uni-app 项目
- 集成 Pinia 状态管理、uni-ui 组件库、SCSS 预处理器
- 配置 `@/` 路径别名、uni-ui easycom 自动引入
- 配置微信小程序 `appid` 与 `pages.json` TabBar

#### 类型定义
- `types/user.ts`：用户角色、用户信息、登录结果
- `types/goods.ts`：商品状态、商品成色、商品查询条件
- `types/order.ts`：订单状态、订单信息

#### 工具封装
- `utils/request.ts`：基于 `uni.request` 的 HTTP 封装，支持 Token 自动注入、401 拦截跳转、Mock 数据辅助
- `utils/constants.ts`：全局常量（分类列表、成色列表、缓存 Key）

#### Pinia Store
- `stores/user.ts`：用户登录态、角色权限判断、信息持久化
- `stores/goods.ts`：商品列表缓存、当前商品、加载状态
- `stores/order.ts`：买家订单、卖家订单、订单操作

#### MVP 页面实现
- **首页** (`pages/index/index`)：搜索栏、分类快捷入口、双列瀑布流商品卡片
- **分类页** (`pages/category/category`)：左侧分类导航 + 右侧商品列表
- **发布页** (`pages/publish/publish`)：商品标题、描述、价格、原价、分类选择、成色选择、图片上传（最多 9 张）
- **消息页** (`pages/message/message`)：收到的求购 / 我的求购，支持卖家确认 / 取消交易
- **个人中心** (`pages/profile/profile`)：用户信息卡片、数据统计、订单入口、退出登录
- **登录页** (`pages/login/login`)：微信一键登录（Mock）、手机号登录占位
- **商品详情** (`pages/goods-detail/goods-detail`)：轮播图、价格、标签、卖家信息、立即购买
- **搜索页** (`pages/search/search`)：关键词搜索 + 排序筛选（最新 / 价格升序 / 价格降序 / 最热）
- **订单页** (`pages/order/order`)：Tab 切换「我买到的 / 我卖出的」，展示订单状态与操作按钮

#### Mock 数据
- 内置 12 条模拟商品数据，覆盖多个分类和成色
- 内置模拟用户数据与订单数据
- 所有 API 接口层默认返回 Mock 数据，可直接运行预览
