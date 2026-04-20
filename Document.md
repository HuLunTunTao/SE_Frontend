# 校园二手交易平台 - 项目文档

## 一、项目概述

本项目是一个基于 **Vue 3 + TypeScript + uni-app** 开发的校园二手交易平台微信小程序，面向校内师生提供闲置物品发布、浏览、交易等功能。

### 核心功能
- 用户注册与登录（微信授权绑定）
- 商品发布与管理（标题、描述、价格、分类、成色、图片）
- 商品浏览与搜索（分类筛选、价格排序、关键词搜索）
- 交易功能（发起购买、卖家确认/取消、订单状态跟踪）

### 加分功能
- 数据统计与报表（商品发布量、成交量、用户活跃度等）
- AI 智能辅助（商品标题优化、描述自动生成）

---

## 二、技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | Vue 3 (Composition API) |
| 开发语言 | TypeScript |
| 跨平台框架 | uni-app (Vue3 版本) |
| 状态管理 | Pinia |
| UI 组件 | uni-ui + 自定义组件 |
| 样式预处理器 | SCSS |
| 构建工具 | Vite |

---

## 三、环境配置

### 1. 基础依赖

确保本地已安装：
- [Node.js](https://nodejs.org/) >= 18
- [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)（最新稳定版）

### 2. 安装项目依赖

```bash
npm install
```

已安装的核心依赖包：

| 包名 | 版本 | 说明 |
|------|------|------|
| `vue` | 3.4.21 | 前端框架 |
| `pinia` | 2.1.7 | 状态管理 |
| `@dcloudio/uni-app` | 3.0.0-alpha | uni-app 核心 |
| `@dcloudio/uni-ui` | latest | 官方 UI 组件库 |
| `sass` | latest | SCSS 预处理器 |

### 3. 微信小程序 AppID 配置

当前项目已配置的测试 AppID：
- `manifest.json` -> `mp-weixin.appid`: `wx56324b83dbd686e7`
- `project.config.json` -> `appid`: `wx56324b83dbd686e7`

> **注意**：如需上线，请替换为你自己在微信公众平台注册的小程序 AppID。

---

## 四、目录结构

```
se-uniapp-mvp/
├── dist/                          # 构建输出目录
│   └── build/mp-weixin/           # 微信小程序编译产物
├── src/
│   ├── api/                       # 接口层（含 Mock 数据）
│   │   ├── user.ts                # 用户相关接口
│   │   ├── goods.ts               # 商品相关接口
│   │   └── order.ts               # 订单相关接口
│   ├── components/                # 公共组件
│   ├── composables/               # 组合式函数
│   ├── pages/                     # 页面
│   │   ├── index/                 # 首页（商品列表）
│   │   ├── category/              # 分类浏览
│   │   ├── publish/               # 发布闲置
│   │   ├── message/               # 交易消息
│   │   ├── profile/               # 个人中心
│   │   ├── login/                 # 登录/注册
│   │   ├── goods-detail/          # 商品详情
│   │   ├── search/                # 搜索筛选
│   │   └── order/                 # 我的订单
│   ├── static/                    # 静态资源
│   ├── stores/                    # Pinia 状态管理
│   │   ├── index.ts               # Store 入口
│   │   ├── user.ts                # 用户状态
│   │   ├── goods.ts               # 商品状态
│   │   └── order.ts               # 订单状态
│   ├── types/                     # TypeScript 类型定义
│   │   ├── user.ts
│   │   ├── goods.ts
│   │   └── order.ts
│   ├── utils/                     # 工具函数
│   │   ├── request.ts             # HTTP 请求封装
│   │   └── constants.ts           # 常量定义
│   ├── App.vue                    # 应用根组件
│   ├── main.ts                    # 应用入口
│   ├── manifest.json              # 应用配置（AppID、权限等）
│   ├── pages.json                 # 页面路由 + TabBar 配置
│   └── uni.scss                   # uni 全局 SCSS 变量
├── index.html
├── package.json
├── tsconfig.json                  # TS 配置（含 @/ 别名）
├── vite.config.ts                 # Vite 配置（含 @/ 别名）
└── Document.md                    # 本文档
```

---

## 五、开发命令

```bash
# 启动微信小程序开发模式（热更新）
npm run dev:mp-weixin

# 启动 H5 开发模式
npm run dev:h5

# 构建微信小程序生产包
npm run build:mp-weixin

# 构建 H5 生产包
npm run build:h5

# TypeScript 类型检查
npm run type-check
```

---

## 六、运行与预览

### 方式一：微信开发者工具（推荐）

1. 执行构建命令：
   ```bash
   npm run dev:mp-weixin
   # 或
   npm run build:mp-weixin
   ```

2. 打开**微信开发者工具** → 点击「导入项目」

3. 选择项目目录下的 `dist/build/mp-weixin` 文件夹

4. 填入你的小程序 AppID（或选择测试号）

5. 点击「确定」即可预览

### 方式二：H5 浏览器预览

```bash
npm run dev:h5
```

浏览器会自动打开 `http://localhost:3000`（具体端口以终端输出为准）。

> **注意**：部分微信小程序专有 API（如 `wx.login`、扫码等）在 H5 环境下不可用。

---

## 七、小程序上线部署流程

### 1. 申请小程序账号

- 访问 [微信公众平台](https://mp.weixin.qq.com/)
- 注册「小程序」账号
- 获取小程序 **AppID** 和 **AppSecret**

### 2. 配置项目 AppID

修改以下两个文件中的 `appid` 为你自己的 AppID：

- `src/manifest.json`
  ```json
  "mp-weixin": {
    "appid": "你的AppID"
  }
  ```

- `src/project.config.json`
  ```json
  "appid": "你的AppID"
  ```

### 3. 配置服务器域名

登录微信公众平台 → 开发 → 开发设置 → 服务器域名，配置以下合法域名：

| 域名类型 | 说明 |
|----------|------|
| request 合法域名 | 你的后端 API 域名，如 `https://api.example.com` |
| uploadFile 合法域名 | 图片上传服务器域名 |
| downloadFile 合法域名 | 图片下载服务器域名 |

> **注意**：域名必须支持 HTTPS，且已完成 ICP 备案。

### 4. 构建生产包

```bash
npm run build:mp-weixin
```

### 5. 上传代码

1. 打开微信开发者工具
2. 导入 `dist/build/mp-weixin`
3. 点击右上角「上传」按钮
4. 填写版本号（如 `1.0.0`）和项目备注

### 6. 提交审核与发布

1. 登录 [微信公众平台](https://mp.weixin.qq.com/)
2. 进入「管理」→「版本管理」
3. 找到「开发版本」，点击「提交审核」
4. 填写小程序相关信息，提交审核
5. 审核通过后，点击「发布」即可上线

---

## 八、后端接口对接说明

当前项目使用 **Mock 数据** 运行，所有 API 请求均返回本地模拟数据。

如需接入真实后端，请修改 `src/utils/request.ts` 中的 `BASE_URL`，并替换 `src/api/` 目录下各模块的请求实现。

### 请求封装特性

- 自动携带 `Authorization: Bearer <token>` 请求头
- 401 自动跳转登录页
- 统一的错误提示处理

### 推荐后端接口规范

```
POST /auth/wx-login          # 微信登录
POST /auth/phone-login       # 手机号登录
GET  /user/profile           # 获取用户信息
PUT  /user/profile           # 更新用户信息
GET  /goods                  # 商品列表（支持分页、筛选、排序）
GET  /goods/:id              # 商品详情
POST /goods                  # 发布商品
PUT  /goods/:id              # 编辑商品
DELETE /goods/:id            # 删除商品
POST /orders                 # 创建订单
GET  /orders/buyer           # 买家订单列表
GET  /orders/seller          # 卖家订单列表
PUT  /orders/:id/status      # 更新订单状态
```

---

## 九、常见问题

### Q1: 编译报错 `Preprocessor dependency "sass" not found`

```bash
npm install sass --save-dev
```

### Q2: 微信开发者工具提示 `AppID 不合法`

检查 `manifest.json` 和 `project.config.json` 中的 `appid` 是否填写正确，或临时使用「测试号」。

### Q3: 图片上传在开发者工具中无法使用

图片上传功能依赖微信真机环境，建议在真机预览或调试模式下测试。

### Q4: `uni-ui` 组件未正确显示

确认 `pages.json` 中已配置 `easycom` 自动引入规则：

```json
"easycom": {
  "autoscan": true,
  "custom": {
    "^uni-(.*)": "@dcloudio/uni-ui/lib/uni-$1/uni-$1.vue"
  }
}
```

---

## 十、开发团队

- **项目类型**：课程作业 / 校园实践项目
- **目标平台**：微信小程序
- **适用场景**：高校校园二手闲置交易

---

> 本文档随项目迭代持续更新。如有疑问，请参考 [uni-app 官方文档](https://uniapp.dcloud.net.cn/)。
