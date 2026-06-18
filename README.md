<div align="center">
  <img src="./docs/images/icon-256.png" alt="SE Frontend logo" height="96">
  <h1>SE Frontend</h1>
  <p>校园二手交易平台微信小程序前端，基于 Uni-app + Vue 3 + TypeScript</p>
</div>

## 技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 跨端框架 | Uni-app 3 | 目标平台：微信小程序（mp-weixin），保留 H5 构建能力 |
| UI 框架 | Vue 3.4 | Composition API + `<script setup>` |
| 语言 | TypeScript | 严格类型检查 |
| 构建工具 | Vite 5.2 + `@dcloudio/vite-plugin-uni` | 编译与平台适配 |
| 样式 | SCSS | 暖纸色（`#F3F1E8`）为基调的自定义设计系统 |
| 富文本 | `marked` + `mp-html` | AI 消息 Markdown 渲染与富文本 |
| 质量工具 | vue-tsc / eslint / prettier / Vitest | 类型检查、代码规范、单元测试 |

## 快速开始

1. 更新 Uni-app 依赖到指定版本

   ```bash
   npx @dcloudio/uvm@latest
   ```

2. 运行、发布 uni-app

   ```bash
   npm run dev:mp-weixin
   npm run build:mp-weixin
   ```

   或使用 Bun：

   ```bash
   bun run dev:mp-weixin
   bun run build:mp-weixin
   ```

3. 运行小程序

   打开微信开发者工具，导入项目：`dist/<dev 或 build>/mp-weixin/`

## 架构设计

### 整体架构

SE Frontend 是一个基于 **uni-app 3 + Vue 3 + TypeScript** 的跨平台小程序前端，目标运行平台为微信小程序。入口为 `src/main.ts`，导出 `createSSRApp` 工厂函数。`src/App.vue` 在 `onLaunch` 时完成三件事：恢复用户会话、安装全局路由拦截器、异步拉取后端运行时配置。

大量使用 `#ifdef H5` / `#ifndef H5` 条件编译区分小程序与 H5 行为（如 TabBar、文件上传策略）。

### 页面结构与路由设计

**页面注册**（`src/pages.json`）：uni-app 采用 `pages.json` 作为页面注册表，当前共注册 27 个页面，覆盖首页商品瀑布流、商品详情、发布编辑、订单管理、消息聊天、个人中心、钱包、收藏、举报申诉、评价、认证、AI 对话等模块。

底部 TabBar 为**自定义组件**（`custom: true`），五个 Tab 分别为：首页、消息、发布、订单、我的。小程序端使用 `custom-tab-bar/` 原生实现，H5 端使用 `src/components/tab-bar.vue` 组件替代。

**路由访问控制**：前端路由基于 uni-app 页面栈（`uni.navigateTo`、`uni.switchTab` 等），通过 `src/services/router.ts` 实现集中式路由白名单与访问控制：

- 所有可导航路径在 `ROUTES` 常量中集中定义，页面组件通过 `navigate(ROUTES.xxx)` 跳转。
- `routeDefinitions` 为每个路径定义 `access` 级别，分为三级：
  - `public`：任意访问（如首页、商品详情、登录页）
  - `logged_in`：需要登录（如消息、收藏、聊天）
  - `verified`：需要完成邮箱认证（如发布商品、订单、钱包）
- `navigate(url)` 内部调用 `checkNavigation(url)` 做权限校验：路径不在白名单中则提示"页面暂未实现"；权限不足则自动重定向到登录页或邮箱认证页，并携带 `redirect` 参数以便登录后回跳。
- `installNavigationGuards()` 通过 `uni.addInterceptor` 拦截 `navigateTo`、`redirectTo`、`reLaunch`、`switchTab`，实现全局无死角的导航守卫。
- TabBar 点击通过 `getApp().globalData.checkIsLoggedIn()` 获取实时鉴权状态，避免与 Vue Store 不同步。

> **重要约束**：新增页面必须在两处注册，缺一不可：
> 1. `src/pages.json`（uni-app 编译要求）
> 2. `src/services/router.ts` 的 `ROUTES` 常量 + `routeDefinitions`（自定义导航守卫要求）

### API 服务层设计

采用**分层设计**：底层通用请求 → 领域 API 模块 → 统一导出。

**底层请求封装**（`src/services/request.ts`）：

- 自动拼接 `APP_CONFIG.apiBaseUrl`
- 默认从 `useAppStore()` 读取 JWT，通过 `Authorization: Bearer` 发送；支持 `authScope` 参数控制是否携带 Token
- 显式手动序列化 GET 查询参数，避免 uni-app 跨平台序列化不可靠
- 自动剔除请求数据中的 `undefined`
- HTTP 非 2xx 或业务 `code !== 200` 时抛出 `ApiRequestError`
- 401 自动退出：当 `authScope === 'user'` 且收到 401 时，自动清除会话、提示"登录已失效"并重定向到登录页（带防抖）

**领域 API 模块**（`src/services/real/`）：按业务域拆分为 `authApi`、`itemApi`、`orderApi`、`conversationApi`、`sellerApi`、`reportApi`、`favoriteApi`、`altchaApi`、`aiApi`，通过 `src/services/real/index.ts` barrel export。

**DTO 转换层**（`src/services/real/converters.ts`）：前后端类型不完全一致时进行显式映射：
- ID 类型转换：后端 `user_id` 等为 `number`，前端使用 branded type（`UserId`、`ItemId` 等）
- 角色/权限映射：后端 `role` 为 `'guest' | 'user' | 'verified'`，前端归一化为 `'guest' | 'user'`
- 订单对手方展开：根据当前用户角色自动判断 `counterparty` 应映射为买家还是卖家

> 后端 DTO 变更后，需同步更新 `real/types.ts`（后端响应类型）、`converters.ts`（映射逻辑）、`types/models.ts`（前端领域模型）。

### 类型系统与模型定义

**前端领域模型**（`src/types/models.ts`）：前端的单一事实来源，使用 branded type 防止 ID 类型混用，显式枚举所有状态（`ItemStatus`、`OrderStatus`、`UserRole`、`TradeLocation`、`ItemCondition` 等）。核心实体包括 `UserProfile`、`ItemSummary`/`ItemDetail`、`OrderSummary`/`OrderDetail`、`WalletBalance`/`WalletTransaction`、`ConversationSummary`/`MessageItem`、`AiConversationSummary`/`AiMessageItem` 等。

**API 类型**（`src/types/api.ts`）：定义通用响应结构 `ApiResponse<T>`、`PagedList<T>`、Rust 风格的 `Result<T, E>`。

**后端原始响应类型**（`src/services/real/types.ts`）：记录后端 API 返回的原始 JSON 结构，与 `models.ts` 解耦，允许转换器在字段名/类型不一致时进行适配。

### 会话管理

使用 Vue 3 `reactive` 实现极简全局 Store（非 Pinia），包含 `user`、`token`、`tokenExpiresAt`、`itemFilter`、`toast`、`orderRoleIntent`。

- **持久化**：`setUserSession()` 将 session 写入 `uni.setStorageSync`，`restoreUserSession()` 在 App 启动/后台恢复时读取并校验过期时间
- **过期判定**：任何导航或 API 请求前均检查 `isUserSessionExpired()`
- **Toast 封装**：`showToast()` 统一封装 `uni.showToast`，1.8 秒后自动清理状态

### 公共组件复用

组件按功能域分层存放于 `src/components/`：

**通用基础组件**：`app-shell` / `page-shell`（页面外壳）、`empty-state`（空状态占位）、`status-tag`（状态标签，五种 tone）、`tab-bar`（H5 端自定义底部 TabBar）

**业务组件**（`src/components/user/`）：`altcha-challenge`（防机器人验证）、`confirm-sheet`（底部确认弹窗）、`info-row`（信息展示行）、`paper-section`（纸质风格区块标题）、`segmented-control`（分段控制器）、`star-rating`（星级评分）、`status-filter`（状态筛选器）、`sticky-action-bar`（吸底操作栏）

**AI 组件**：`MarkdownMessage.vue` — AI 消息 Markdown 渲染，消费 `marked` 与运行时配置中的图片白名单

**样式体系**：
- **Legacy 工具类**：`.shell`、`.card`、`.button`、`.input` 等（灰蓝色调，圆角大阴影），保留供旧页面兼容
- **Paper 设计系统**（当前主推）：`.paper-panel`、`.paper-input`、`.paper-textarea`、`.paper-btn`、`.paper-label`、`.paper-divider`，采用暖纸色（`#fdfbf6`）、墨绿色（`#00873c`）、细边框（`#e5e0d6`）

### 关键设计决策

1. **跨平台条件编译**：大量使用 `#ifdef H5` / `#ifndef H5` 区分小程序与 H5 行为。
2. **无 Pinia 的极简 Store**：使用原生 Vue `reactive` 做全局状态，减少依赖，但需手动处理持久化与跨组件同步。
3. **显式 DTO 转换**：所有 API 响应经过 `types.ts` + `converters.ts` 两层转换，前后端类型演进解耦。
4. **识图搜索与 ALTCHA 集成**：图片搜索前强制 ALTCHA 人机验证，验证通过后携带 `proof_token` 调用识图接口，防止滥用。
5. **运行时配置拉取**：App 启动异步拉取后端配置（如图片域名白名单），失败时使用硬编码 fallback，不阻塞启动流程。

## 相关仓库

- [SE_Backend](https://github.com/HuLunTunTao/SE_Backend) — 后端服务（Bun + Elysia + PostgreSQL）
- [SE_Admin](https://github.com/HuLunTunTao/SE_Admin) — 管理后台（React 19 + Vite）
- [SE_ImageSearch](https://github.com/HuLunTunTao/SE_ImageSearch) — 识图搜索组件（Rust + ONNX + MobileCLIP）
