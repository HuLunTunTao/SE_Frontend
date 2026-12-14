<div align="center">
  <img src="./docs/images/icon-256.png" alt="禾易遗 Icon" height="88" />
  &nbsp;&nbsp;&nbsp;
  <img src="./docs/images/logo-banner.png" alt="中国农业大学 禾易遗 Logo" height="88" />
  <h1>禾易遗 · SE Frontend</h1>
  <p><strong>中国农业大学校园二手交易平台学生端（《软件工程》课程设计）</strong></p>
  <p>基于 Uni-app 3 + Vue 3 + TypeScript，融合「问 AI」购物 Agent、以图搜图、向量化语义搜索与个性化喜好推荐</p>
  <p>
    <a href="#核心亮点与-ai-能力">核心亮点</a> ·
    <a href="#页面与实机演示">页面演示</a> ·
    <a href="./docs/pages-showcase.md">完整图集</a> ·
    <a href="#架构设计">架构设计</a> ·
    <a href="#快速开始">快速开始</a> ·
    <a href="#相关仓库">相关仓库</a>
  </p>
</div>

---

## 项目简介

**禾易遗（SE Frontend）** 是面向中国农业大学师生的校园二手交易平台学生端，基于 **Uni-app 3 + Vue 3 + TypeScript** 构建，目标发布平台为**微信小程序（`mp-weixin`）**，同时保留完整的 **H5** 构建与演示能力。

应用采用暖纸色（`#F3F1E8` / `#fdfbf6`）搭配 CAU 墨绿（`#00873c`）的**纸墨设计系统**，覆盖商品瀑布流浏览、AI 智能导购、以图搜物、语义搜索、商品发布与管理、模拟钱包与担保交易、实时私信、收藏、评价、举报与申诉等 **27 个完整业务页面**。

> **课程演示定位说明**：本项目使用**模拟钱包**与**模拟担保托管**完成交易闭环演示，不接入真实支付、真实资金清算或商业物流。

---

## 核心亮点与 AI 能力

| 能力模块 | 核心体验与技术实现 |
| --- | --- |
| **🤖 问 AI（真 Tool-Calling 购物 Agent）** | 不只是普通问答机器人：支持 **SSE 流式输出 + Markdown 渲染 + 内嵌真实在售商品卡片**。模型可自主调用后端 7 个真实业务工具，完成自然语言找货、多商品细节比价、以及基于用户历史行为的个性化推荐。 |
| **📷 以图搜图（识图找同款）** | 拍照或从相册选图直传腾讯云 COS，前置自托管 **ALTCHA 工作量证明（微信小程序原生组件 + WASM 求解器）** 防滥用，经独立 Rust + MobileCLIP-S1 服务提取 512 维视觉向量，精准召回校园在售同款教材与生活用品。 |
| **🔎 混合向量化语义搜索** | 搜索框同时支持字面关键词与自然语言场景描述——输入「宿舍夜里看书照明」「烧热水」等商品标题里并未出现的词句，后端通过 **关键词 + 智谱 GLM `embedding-3`（1024 维）RRF 融合 + 断崖检测** 返回高度相关的在售商品。 |
| **✨ 个性化喜好推荐信息流** | 首页「推荐」信息流结合用户在平台的收藏与有效购买画像向量，动态匹配商品偏好向量，并通过稀少类别探索名额与类别均匀交错避免单一品类霸屏；新用户无画像时自动启用类别均衡冷启动。 |
| **✍️ AI 辅助发布（智能生成标题/描述）** | 发布闲置时，可根据已填描述或实拍照片一键调用「AI 生成名称 / 描述」，自动提炼教材名、成色与卖点并回填表单，降低发帖门槛。 |
| **🛡️ 完整校园交易闭环** | 校园邮箱验证码认证、下单即锁货防超卖、模拟钱包担保流转、WebSocket 实时私信与交易系统事件卡片、订单状态机与纠纷申诉全链路打通。 |

---

## 页面与实机演示

> 以下实机截图与动图均来自 Uni-app H5 移动端宽度运行环境与真实校园二手商品备份数据（封面与头像是对象存储实拍）。更多登录认证、关键词搜索、订单各状态、钱包流水、私信与个人中心画面请查阅 [**完整页面与功能演示图集**](./docs/pages-showcase.md)。

### 1. 核心业务页面一览

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/demo/home.png" alt="首页推荐流" width="210" />
      <br />
      <strong>首页推荐信息流</strong><br />
      <sub>融合喜好推荐、地点筛选、识图与问 AI 入口</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/item-detail.png" alt="商品详情页" width="210" />
      <br />
      <strong>商品详情</strong><br />
      <sub>实拍封面、价格、成色、交易地点与立即下单</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/publish-ai-name.png" alt="AI 辅助发布商品" width="210" />
      <br />
      <strong>发布商品 · AI 生成名称</strong><br />
      <sub>结合描述/图片一键生成规范商品标题</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/chat.png" alt="交易私信聊天" width="210" />
      <br />
      <strong>实时私信与交易卡片</strong><br />
      <sub>顶部挂接商品卡，自动插入下单/付款系统消息</sub>
    </td>
  </tr>
</table>

### 2. 「问 AI」购物 Agent 实机演示

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/demo/ai-find-textbook.gif" alt="问AI找教材流式演示" width="240" />
      <br />
      <strong>自然语言找货（SSE 流式 + 商品卡）</strong><br />
      <sub>多轮追问「找一本更便宜的数据结构教程」，流式输出并渲染真实在售商品卡片</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/demo/ai-compare-full.png" alt="问AI比价两本教材完整回复" width="240" />
      <br />
      <strong>多商品智能比价（分析 + 商品卡）</strong><br />
      <sub>对比最便宜的两本《计算机操作系统》（¥18 培黎校区 vs ¥20 东校区），给出版本、差价与笔记差异并附实拍卡片</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/demo/ai-recommend-full.png" alt="问AI基于偏好向量推荐完整回复" width="240" />
      <br />
      <strong>基于用户画像的喜好推荐</strong><br />
      <sub>结合历史购买偏好调用 <code>recommend_for_me</code>，给出推荐说明并渲染 5 件相关《计算机网络》实拍商品卡</sub>
    </td>
  </tr>
</table>

### 3. 向量化语义搜索、以图搜图与 ALTCHA 防刷演示

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/demo/search-semantic-lamp.gif" alt="文本语义搜索演示" width="210" />
      <br />
      <strong>向量化语义搜索</strong><br />
      <sub>搜「宿舍夜里看书照明」（标题不含该词），1024 维向量召回多款台灯</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/image-search-book.gif" alt="教材以图搜图演示" width="210" />
      <br />
      <strong>以图搜图 · 教材找同款</strong><br />
      <sub>上传另一张《计算机操作系统》实拍，直接命中在售同款二手教材</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/image-search-kettle.gif" alt="水壶以图搜图演示" width="210" />
      <br />
      <strong>以图搜图 · 日用电器</strong><br />
      <sub>上传水壶实拍图，首位召回同款水壶及相近电热器具</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/demo/altcha-verify.gif" alt="ALTCHA 自托管人机验证演示" width="210" />
      <br />
      <strong>ALTCHA PoW 人机验证</strong><br />
      <sub>本地 WASM 求解工作量证明并校验通过，解锁发码 / 识图等受保护操作</sub>
    </td>
  </tr>
</table>

> 📂 **查看更多页面**：登录与校园邮箱认证（含 ALTCHA 验证态）、筛选面板、关键词与语义搜索更多示例、问 AI 推荐动图与历史会话、卖家主页、订单与模拟钱包、系统通知等，见 [**`docs/pages-showcase.md`**](./docs/pages-showcase.md)。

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

入口为 `src/main.ts`（导出 `createSSRApp` 工厂函数）。`src/App.vue` 在 `onLaunch` 阶段完成三项初始化：恢复本地用户会话、安装全局路由拦截守卫、异步拉取后端运行时配置（含图片域名白名单，失败时安全降级）。

代码中使用 `#ifdef H5` / `#ifndef H5` 条件编译处理小程序与 H5 差异（如底部 TabBar、COS 文件直传实现与 WebSocket 行为）。

### 页面结构与三级路由守卫

- **页面注册**（`src/pages.json`）：共注册 **27 个页面**，涵盖商品浏览、识图/语义搜索、商品详情、发布编辑、订单管理、实时聊天、个人中心、模拟钱包、收藏、举报申诉、评价、邮箱认证与问 AI 等完整模块。
- **自定义 TabBar**（`custom: true`）：五个 Tab 为 **首页、消息、发布、订单、我的**。小程序端由原生 `custom-tab-bar/` 实现，H5 端由 `src/components/tab-bar.vue` 替代。
- **集中式路由访问控制**（`src/services/router.ts`）：
  - 所有页面路径统一定义于 `ROUTES` 与 `routeDefinitions`，并划分为三个权限等级：
    - `public`：任意访问（首页、商品详情、登录页等）
    - `logged_in`：需登录（消息、收藏、私信聊天等）
    - `verified`：需完成校园邮箱认证（发布商品、下单、订单管理、模拟钱包等）
  - `installNavigationGuards()` 通过 `uni.addInterceptor` 拦截 `navigateTo`、`redirectTo`、`reLaunch`、`switchTab`，权限不足时携带 `redirect` 参数自动跳转登录或邮箱认证页。

> **开发约束**：新增页面必须在 `src/pages.json` 与 `src/services/router.ts`（`ROUTES` + `routeDefinitions`）两处同步注册。

### API 服务层与 DTO 转换

采用三层结构：**底层请求封装 → 领域 API 模块 → 显式 DTO 转换器**。

- **底层封装**（`src/services/request.ts`）：自动拼接 `APP_CONFIG.apiBaseUrl`、注入 `Authorization: Bearer <JWT>`、手动序列化 GET 参数确保跨平台一致、剔除 `undefined`、统一抛出 `ApiRequestError`，并在收到 `401` 时防抖清理会话并重定向登录页。
- **领域 API 模块**（`src/services/real/`）：按业务域拆分为 `authApi`、`itemApi`、`orderApi`、`conversationApi`、`sellerApi`、`reportApi`、`favoriteApi`、`altchaApi`、`aiApi`。
- **DTO 转换与模型隔离**（`src/services/real/converters.ts` + `src/types/models.ts`）：前后端字段演进解耦，通过 Branded Types（`UserId`、`ItemId` 等）防止 ID 混用，并根据当前用户角色自动展开订单对手方。
- **图片 COS 直传集成**：客户端向后端申请一次性上传 Policy，直接 `POST` 文件至腾讯云 COS 后调用确认接口换取 `image_id`，二进制流量不经过业务后端。

### 会话管理与公共组件

- **极简全局 Store**：基于 Vue 3 `reactive` 维护 `user`、`token`、`tokenExpiresAt`、`itemFilter`、`toast`、`orderRoleIntent`，通过 `uni.setStorageSync` 持久化，每次路由与请求前校验过期时间。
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
