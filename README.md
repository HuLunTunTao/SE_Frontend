<div align="center">
  <img src="./docs/images/icon-256.png" alt="禾易遗 Icon" height="88" />
  &nbsp;&nbsp;&nbsp;
  <img src="./docs/images/logo-banner.png" alt="中国农业大学 禾易遗 Logo" height="88" />
  <h1>禾易遗 · SE Frontend</h1>
  <p><strong>中国农业大学校园二手交易平台学生端（《软件工程》课程设计）</strong></p>
  <p>用关键词、照片或一句话找商品，也可以让「问 AI」帮忙比价。</p>
  <p>
    <a href="#核心亮点与-ai-能力">功能概览</a> ·
    <a href="#页面与实机演示">页面演示</a> ·
    <a href="./docs/pages-showcase.md">完整图集</a> ·
    <a href="#架构设计">架构设计</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#相关仓库">相关仓库</a>
  </p>
</div>

---

## 项目简介

**SE Frontend** 是「禾易遗」面向中国农业大学师生的学生端。项目使用 Uni-app 3、Vue 3 和 TypeScript 开发，主要发布到微信小程序（`mp-weixin`），也可以构建 H5 版本用于演示。

学生端共有 27 个页面。用户可以在首页的瀑布流里浏览和收藏商品，私信卖家约定交易地点，也可以发布和管理自己的闲置物品。界面沿用「纸墨」配色，以暖纸色（`#F3F1E8` / `#fdfbf6`）为底色，搭配 CAU 墨绿（`#00873c`）。

> 钱包和担保交易仅用于课程模拟，不涉及真实支付、资金清算或商业物流。

---

## 核心亮点与 AI 能力

| 功能 | 使用方式与实现 |
| --- | --- |
| **问 AI** | 可以直接问「还有更便宜的吗？」或让助手比较几件商品。模型按需调用后端的 7 个工具，结合用户的历史记录推荐商品。前端通过 SSE 接收回复，逐段渲染 Markdown 和在售商品卡片。 |
| **以图搜图** | 拍照或从相册选图，就能查找相似的教材和日用品。小程序通过原生组件和 WASM 完成自托管的 ALTCHA 验证，图片直传腾讯云 COS。独立的 Rust 服务用 MobileCLIP-S1 提取 512 维向量。 |
| **语义搜索** | 想找台灯，可以搜「宿舍夜里看书照明」。后端用 RRF 合并关键词和智谱 GLM `embedding-3`（1024 维）的检索结果，再用断崖检测过滤相关性较低的商品。 |
| **首页推荐** | 首页根据收藏和有效购买记录计算用户兴趣与商品的匹配程度。不同类别的商品交错展示，较少出现的品类也有预留位置。新用户先看到各品类均衡分布的商品。 |
| **辅助发布** | 填写描述或上传实拍图后，点击「AI 生成名称 / 描述」，生成的内容会自动填入表单。例如，发布教材时可以从照片中提取书名。 |
| **校园交易** | 通过校园邮箱验证码认证后即可下单。下单时系统锁定商品，交易使用模拟钱包和担保托管。买卖双方可以通过 WebSocket 实时收发私信和订单状态卡片，遇到问题可举报或申诉，交易完成后可评价。 |

---

## 页面与实机演示

> 截图和动图来自 Uni-app H5 版，按手机屏幕宽度展示。演示使用校园二手商品的备份数据，商品封面和头像取自对象存储。登录、订单、钱包流水和个人中心等页面见[完整图集](./docs/pages-showcase.md)。

### 1. 核心业务页面一览

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/demo/home.png" alt="首页推荐流" width="210" />
      <br />
      <strong>首页推荐信息流</strong><br />
      <sub>按交易地点筛选推荐商品，也可以用图片搜索或「问 AI」。</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/item-detail.png" alt="商品详情页" width="210" />
      <br />
      <strong>商品详情</strong><br />
      <sub>查看实拍图、价格、成色和交易地点，确认后即可下单。</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/publish-ai-name.png" alt="AI 辅助发布商品" width="210" />
      <br />
      <strong>发布商品 · AI 生成名称</strong><br />
      <sub>根据描述或照片生成商品标题。</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/chat.png" alt="交易私信聊天" width="210" />
      <br />
      <strong>实时私信与交易卡片</strong><br />
      <sub>聊天窗口顶部显示商品卡片，下单和付款后会收到系统消息。</sub>
    </td>
  </tr>
</table>

### 2. 用「问 AI」找书、比价和看推荐

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/demo/ai-find-textbook.gif" alt="问AI找教材流式演示" width="240" />
      <br />
      <strong>追问更便宜的教材</strong><br />
      <sub>追问「找一本更便宜的数据结构教程」，回复会逐段显示，并附上在售教材卡片。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/demo/ai-compare-full.png" alt="问AI比价两本教材完整回复" width="240" />
      <br />
      <strong>比较两本教材</strong><br />
      <sub>两本最便宜的《计算机操作系统》分别在培黎校区（¥18）和东校区（¥20）。回复列出版本、差价和笔记情况，并附实拍图。</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/demo/ai-recommend-full.png" alt="问AI基于偏好向量推荐完整回复" width="240" />
      <br />
      <strong>按购买记录推荐</strong><br />
      <sub>助手调用 <code>recommend_for_me</code>，根据购买记录列出 5 件与《计算机网络》相关的商品，并说明推荐理由。</sub>
    </td>
  </tr>
</table>

### 3. 语义搜索、以图搜图与 ALTCHA 验证

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/demo/search-semantic-lamp.gif" alt="文本语义搜索演示" width="210" />
      <br />
      <strong>语义搜索</strong><br />
      <sub>搜「宿舍夜里看书照明」，即使标题里没有这句话，也能找到多款台灯。</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/image-search-book.gif" alt="教材以图搜图演示" width="210" />
      <br />
      <strong>以图搜图 · 教材找同款</strong><br />
      <sub>用另一张《计算机操作系统》的照片找到在售的同款教材。</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/image-search-kettle.gif" alt="水壶以图搜图演示" width="210" />
      <br />
      <strong>以图搜图 · 日用电器</strong><br />
      <sub>同款水壶排在第一，后面还有外形相近的电器。</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/altcha-verify.gif" alt="ALTCHA 自托管人机验证演示" width="210" />
      <br />
      <strong>ALTCHA PoW 人机验证</strong><br />
      <sub>设备在本地用 WASM 求解。验证通过后，就可以请求验证码或使用识图搜索。</sub>
    </td>
  </tr>
</table>

> [更多页面截图](./docs/pages-showcase.md)包括校园邮箱认证、筛选面板、关键词搜索、「问 AI」历史会话、卖家主页和系统通知。

---

## 技术栈

| 层级 | 技术选型 | 说明 |
| --- | --- | --- |
| 跨端框架 | Uni-app 3 | 主目标平台微信小程序（`mp-weixin`），同时支持 H5 构建 |
| UI 框架 | Vue 3.4 | Composition API + `<script setup>` |
| 语言 | TypeScript | 严格类型检查与 Branded ID 类型隔离 |
| 构建工具 | Vite 5.2 + `@dcloudio/vite-plugin-uni` | 跨平台条件编译（`#ifdef H5` / `#ifndef H5`） |
| 样式体系 | SCSS | 暖纸色（`#F3F1E8`）+ 墨绿色（`#00873c`）Paper 设计系统 |
| 富文本渲染 | `marked` + `mp-html` | AI 消息 Markdown 渲染与图片域名白名单控制 |
| 人机验证 | `@hltt/altcha-pow-client` | 微信小程序原生 ALTCHA PoW WASM 求解组件 |
| 质量工具 | `vue-tsc` / ESLint 9 / Prettier / Vitest | 类型检查、代码规范、格式化与单元测试 |

---

## 架构设计

### 整体结构

应用入口 `src/main.ts` 导出 `createApp`，由它调用 `createSSRApp` 创建应用。启动时，`src/App.vue` 在 `onLaunch` 中恢复本地会话、安装路由守卫，并异步获取图片域名白名单等运行时配置。即使配置加载失败，应用也会继续启动。

代码中使用 `#ifdef H5` / `#ifndef H5` 条件编译处理小程序与 H5 差异（如底部 TabBar、COS 文件直传实现与 WebSocket 行为）。

### 页面结构与三级路由守卫

- **页面注册**（`src/pages.json`）列出了全部 27 个页面，包括商品、订单、私信、个人中心和「问 AI」等。
- **自定义 TabBar**（`custom: true`）：五个 Tab 为 **首页、消息、发布、订单、我的**。小程序端由原生 `custom-tab-bar/` 实现，H5 端由 `src/components/tab-bar.vue` 替代。
- **集中式路由访问控制**（`src/services/router.ts`）：
  - 所有页面路径统一定义于 `ROUTES` 与 `routeDefinitions`，并划分为三个权限等级：
    - `public`：任意访问（首页、商品详情、登录页等）
    - `logged_in`：需登录（消息、收藏、私信聊天等）
    - `verified`：需完成校园邮箱认证（发布商品、下单、订单管理、模拟钱包等）
  - `installNavigationGuards()` 通过 `uni.addInterceptor` 拦截 `navigateTo`、`redirectTo`、`reLaunch`、`switchTab`，权限不足时携带 `redirect` 参数自动跳转登录或邮箱认证页。

> **开发约束**：新增页面必须在 `src/pages.json` 与 `src/services/router.ts`（`ROUTES` + `routeDefinitions`）两处同步注册。

### API 服务层与 DTO 转换

请求、业务接口和数据转换分别由以下模块处理。

- **请求封装**（`src/services/request.ts`）拼接 `APP_CONFIG.apiBaseUrl`，添加 `Authorization: Bearer <JWT>`，过滤 `undefined` 并手动序列化 GET 参数，确保各平台格式一致。请求失败时抛出 `ApiRequestError`。短时间内收到多次 `401` 时，只清理一次会话并跳转到登录页。
- **领域 API 模块**（`src/services/real/`）：按业务域拆分为 `authApi`、`itemApi`、`orderApi`、`conversationApi`、`sellerApi`、`reportApi`、`favoriteApi`、`altchaApi`、`aiApi`。
- **数据转换**（`src/services/real/converters.ts` 和 `src/types/models.ts`）将后端 DTO 转为页面使用的模型，按当前用户的买卖身份确定交易对方。用 Branded Types 区分 `UserId`、`ItemId` 等，避免混用。
- **图片直传**时，客户端先向后端申请一次性上传 Policy，再将文件直接 `POST` 到腾讯云 COS。上传完成后调用确认接口获取 `image_id`。

### 会话管理与公共组件

- **全局状态**由 Vue 3 的 `reactive` 管理，包括 `user`、`token`、`tokenExpiresAt`、`itemFilter`、`toast` 和 `orderRoleIntent`。应用通过 `uni.setStorageSync` 保存本地数据，在页面跳转和发送请求前检查会话是否过期。
- **公共组件分层**（`src/components/`）：
  - 基础组件：`app-shell`、`page-shell`、`empty-state`、`status-tag`、`tab-bar`
  - 业务组件（`components/user/`）：`altcha-challenge`、`confirm-sheet`、`info-row`、`paper-section`、`segmented-control`、`star-rating`、`status-filter`、`sticky-action-bar`
  - AI 组件：`MarkdownMessage.vue`（流式 Markdown 渲染与图片白名单保护）

---

## 快速开始

### 1. 安装依赖

```bash
npm install
# 或
bun install
```

如需更新 Uni-app 依赖到指定版本：

```bash
npx @dcloudio/uvm@latest
```

### 2. 开发与构建

```bash
# 微信小程序开发 / 构建
npm run dev:mp-weixin
npm run build:mp-weixin

# H5 开发 / 构建（适合快速在浏览器演示）
npm run dev:h5
npm run build:h5
```

打开微信开发者工具，导入 `dist/dev/mp-weixin/` 或 `dist/build/mp-weixin/` 即可预览小程序。

### 3. 质量检查

```bash
npm run type-check      # vue-tsc --noEmit
npm run lint            # eslint . --ext .ts,.vue
npm run format:check    # prettier --check .
npm run check           # 完整静态检查
```

---

## 相关仓库

| 仓库 | 定位 | 核心技术栈 |
| --- | --- | --- |
| **[SE_Frontend](https://github.com/HuLunTunTao/SE_Frontend)**（当前仓库） | 学生端小程序 / H5 | Uni-app 3 · Vue 3 · TypeScript · SCSS |
| **[SE_Backend](https://github.com/HuLunTunTao/SE_Backend)** | 后端核心 API、AI Agent 与向量检索 | Bun · Elysia · Prisma · PostgreSQL / pgvector · Vercel AI SDK |
| **[SE_Admin](https://github.com/HuLunTunTao/SE_Admin)** | 独立 Web 管理后台与 AI 审计台 | React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · TanStack Query |
| **[SE_ImageSearch](https://github.com/HuLunTunTao/SE_ImageSearch)** | 本地 Rust 识图搜索 Worker | Rust · `tract-onnx` · MobileCLIP-S1 · pgvector |
| *[altcha-pow-client-for-uniapp-mp-weixin](https://github.com/HuLunTunTao/altcha-pow-client-for-uniapp-mp-weixin)* | 微信小程序原生 ALTCHA PoW 求解组件 | Uni-app · WebAssembly · PBKDF2 / SHA-256 |
| *[go_email_service](https://github.com/HuLunTunTao/go_email_service)* | 校园邮箱验证码邮件发送微服务 | Go · Gin · SMTP |
