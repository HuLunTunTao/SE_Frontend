# API v1 接入进度与变更日志

## Changelog

### 2026-06-02 — API 层统一重构

**目标**: 所有前端 API 调用收敛到 `apiProvider`，mock 和真实后端共用同一接口契约，一键切换。

**架构变化**

```
改造前                              改造后
pages ──→ mockApi.ts (独立实现)     pages ──→ apiProvider.ts ──┬── realServices (真实 HTTP)
                                                               └── mockAdapter  (对齐签名)
```

**新增文件**
- `src/services/mockAdapter.ts` — 全新 mock 实现，函数签名完全对齐真实后端 API
- `src/services/apiProvider.ts` — 统一出口，`USE_MOCK` 开关切换

**修改文件（14 个）**
| 文件 | 改动摘要 |
|------|----------|
| `App.vue` | `authApi.getProfile()` → `api.user.getProfile()` |
| `composables/use-item-feed.ts` | `itemApi.getItems(filter)` → `api.item.getItems(params)` |
| `pages/auth/login.vue` | 双 import 合并 → `api`；密码/SMS登录 → `api.mockExtensions` |
| `pages/auth/verify-email.vue` | `userApi.*` → `api.user.*` |
| `pages/items/detail.vue` | `itemApi.getItemDetail()`→`api.item.getDetail()`；`orderApi.createOrder()`→`api.order.create()` |
| `pages/orders/detail.vue` | `sellerAction/buyerAction` 拆为 `confirm/cancel/complete`；Result 元组 → try/catch |
| `pages/orders/list.vue` | `getOrders(role)` → `getMyOrders({role})` |
| `pages/seller/items.vue` | `getSellerItems()` → `getMyItems({})` |
| `pages/seller/edit.vue` | `saveItem()` 拆为 `publish()/edit()`；`imageApi` → `api.image` |
| `pages/profile/index.vue` | `userApi.getMyStatistics()` → `api.user.getMyStatistics()` |
| `pages/profile/personal.vue` | `authApi.updateProfile()` → `api.user.updateProfile()` |
| `pages/profile/nickname.vue` | 同上 |
| `pages/messages/index.vue` | `notificationApi.*` → `api.notification.*` |
| `pages/admin/dashboard.vue` | `setUserStatus()` 拆为 `banUser()/unbanUser()` |

**关键命名/签名变更**
| 旧 Mock 函数 | 新统一函数 | 说明 |
|-------------|-----------|------|
| `authApi.loginWithWechat(code)` | `api.user.login(code)` | 对齐 `/user/login` |
| `authApi.getProfile()` → `ApiResponse<T>` | `api.user.getProfile()` → `T` | 去包装 |
| `itemApi.getItemDetail(id)` | `api.item.getDetail(id)` | 对齐 `/user/items/{id}` |
| `itemApi.getSellerItems()` | `api.item.getMyItems(params)` | 对齐 `/user/my/items` |
| `itemApi.saveItem(form)` | `api.item.publish(form)` / `api.item.edit(id, form)` | 对齐 `/user/items/publish` + `/edit` |
| `orderApi.createOrder(id)` | `api.order.create(id)` | 对齐 `/user/orders/create` |
| `orderApi.getOrders(role)` | `api.order.getMyOrders(params)` | 对齐 `/user/my/orders` |
| `orderApi.sellerAction(id, action)` | `api.order.confirm(id)` / `api.order.cancel(id)` | 对齐 `/confirm` + `/cancel` |
| `orderApi.buyerAction(id, 'complete')` | `api.order.complete(id)` | 对齐 `/complete` |
| `adminApi.setUserStatus(id, status)` | `api.admin.banUser(id, reason, dur)` / `api.admin.unbanUser(id)` | 对齐 `/ban` + `/unban` |

---

## API 接入进度

> 状态图例: ✅ 已对接前端 | ⚠️ 真实 service 已实现但页面未接入 | ❌ 前端完全未实现 | 🔧 mock 专属

### 管理员端 `/api/v1/admin/`

| # | 端点 | 方法 | 状态 | 说明 |
|---|------|------|------|------|
| 1 | `/admin/login` | POST | ✅ | `adminApi.login()` |
| 2 | `/admin/test` | GET | ❌ | 调试用 |
| 3 | `/admin/logout` | POST | ⚠️ | `adminApi.logout()` 已实现，store 有 clearAdminSession |
| 4 | `/admin/profile` | GET | ⚠️ | `adminApi.getProfile()` 已实现未使用 |
| 5 | `/admin/change_password` | POST | ⚠️ | `adminApi.changePassword()` 已实现未使用 |
| 6 | `/admin/bootstrap` | POST | ❌ | 无页面 |
| 7 | `/admin/register` | POST | ❌ | 无页面 |
| 8 | `/admin/{id}/delete` | POST | ❌ | 无页面 |
| 9 | `/admin/users` | GET | ✅ | `adminApi.getUsers()` |
| 10 | `/admin/users/{id}` | GET | ⚠️ | `adminApi.getUserDetail()` 已实现未使用 |
| 11 | `/admin/users/{id}/ban` | POST | ✅ | `adminApi.banUser()` |
| 12 | `/admin/users/{id}/unban` | POST | ✅ | `adminApi.unbanUser()` |
| 13 | `/admin/users/{id}/punishments` | GET | ✅ | `adminApi.getPunishments()` |
| 14 | `/admin/users/{id}/items` | GET | ⚠️ | `adminApi.getUserItems()` 已实现未使用 |
| 15 | `/admin/users/{id}/orders` | GET | ⚠️ | `adminApi.getUserOrders()` 已实现未使用 |
| 16 | `/admin/items` | GET | ✅ | `adminApi.getItems()` |
| 17 | `/admin/items/{id}` | GET | ⚠️ | `adminApi.getItemDetail()` 已实现未使用 |
| 18 | `/admin/items/{id}/review` | POST | ✅ | `adminApi.reviewItem()` |
| 19 | `/admin/items/{id}/off_shelf` | POST | ✅ | `adminApi.offShelfItem()` |
| 20 | `/admin/items/{id}/restore` | POST | ✅ | `adminApi.restoreItem()` |
| 21 | `/admin/orders` | GET | ✅ | `adminApi.getOrders()` |
| 22 | `/admin/orders/{id}` | GET | ⚠️ | `adminApi.getOrderDetail()` 已实现未使用 |
| 23 | `/admin/orders/{id}/close` | POST | ✅ | `adminApi.closeOrder()` |
| 24 | `/admin/reports` | GET | ⚠️ | `adminApi.getReports()` 已实现未使用 |
| 25 | `/admin/reports/{id}` | GET | ⚠️ | `adminApi.getReportDetail()` 已实现未使用 |
| 26 | `/admin/reports/{id}/handle` | POST | ⚠️ | `adminApi.handleReport()` 已实现未使用 |
| 27 | `/admin/operation_logs` | GET | ✅ | `adminApi.getOperationLogs()` |
| 28 | `/admin/statistics/overview` | GET | ✅ | `adminApi.getOverview()` |
| 29 | `/admin/statistics/trends` | GET | ⚠️ | `adminApi.getTrends()` 已实现未使用 |
| 30 | `/admin/statistics/categories` | GET | ⚠️ | `adminApi.getCategoryStats()` 已实现未使用 |

**管理员端统计**: 已对接 12 / 30 (40%)

### 用户端 `/api/v1/user/`

| # | 端点 | 方法 | 状态 | 说明 |
|---|------|------|------|------|
| 31 | `/user/login` | POST | ✅ | `userApi.login()` |
| 32 | `/user/logout` | POST | ⚠️ | `userApi.logout()` 已实现未使用 |
| 33 | `/user/profile` | GET | ✅ | `userApi.getProfile()` - App.vue onLaunch |
| 34 | `/user/profile/update` | POST | ✅ | `userApi.updateProfile()` - personal/nickname 页 |
| 35 | `/user/email/send-code` | POST | ✅ | `userApi.sendEmailCode()` - verify-email 页 |
| 36 | `/user/email/verify` | POST | ✅ | `userApi.verifyEmail()` - verify-email 页 |
| 37 | `/user/items` | GET | ✅ | `itemApi.getItems()` - index/profile 瀑布流 |
| 38 | `/user/items/{id}` | GET | ✅ | `itemApi.getDetail()` - items/detail 页 |
| 39 | `/user/items/publish` | POST | ✅ | `itemApi.publish()` - seller/edit 页 |
| 40 | `/user/my/items` | GET | ✅ | `itemApi.getMyItems()` - seller/items 页 |
| 41 | `/user/my/items/{id}` | GET | ✅ | `itemApi.getMyItemDetail()` - seller/edit 编辑模式 |
| 42 | `/user/items/{id}/edit` | POST | ✅ | `itemApi.edit()` - seller/edit 页 |
| 43 | `/user/items/{id}/off_shelf` | POST | ✅ | `itemApi.offShelf()` - seller/items 页 |
| 44 | `/user/items/{id}/restore` | POST | ⚠️ | `itemApi.restore()` 已实现未使用 |
| 45 | `/user/items/{id}/report` | POST | ✅ | `itemApi.report()` - items/detail 页 |
| 46 | `/user/orders/create` | POST | ✅ | `orderApi.create()` - items/detail 页 |
| 47 | `/user/orders/{id}/pay` | POST | ✅ | `orderApi.pay()` - orders/detail 页 |
| 48 | `/user/my/orders` | GET | ✅ | `orderApi.getMyOrders()` - orders/list 页 |
| 49 | `/user/orders/{id}` | GET | ✅ | `orderApi.getDetail()` - orders/detail 页 |
| 50 | `/user/orders/{id}/confirm` | POST | ✅ | `orderApi.confirm()` - orders/detail 页 |
| 51 | `/user/orders/{id}/cancel` | POST | ✅ | `orderApi.cancel()` - orders/detail 页 |
| 52 | `/user/orders/{id}/complete` | POST | ✅ | `orderApi.complete()` - orders/detail 页 |
| 53 | `/user/my/statistics` | GET | ✅ | `userApi.getMyStatistics()` - profile/index 页 |
| 54 | `/user/conversations/start` | POST | ❌ | 聊天功能未实现 |
| 55 | `/user/conversations` | GET | ❌ | 聊天功能未实现 |
| 56 | `/user/conversations/{id}` | GET | ❌ | 聊天功能未实现 |
| 57 | `/user/conversations/{id}/messages` | GET/POST | ❌ | 聊天功能未实现 |
| 58 | `/user/conversations/{id}/read` | POST | ❌ | 聊天功能未实现 |

**用户端统计**: 已对接 22 / 28 (79%)；未对接均为 Conversations 模块

### 公共服务 `/api/v1/`

| # | 端点 | 方法 | 状态 | 说明 |
|---|------|------|------|------|
| 59 | `/image/{id}` | GET | ⚠️ | 图片查看，按需使用 |
| 60 | `/image/upload` | POST | ✅ | `imageApi.upload()` - seller/edit 页 |
| 61 | `/` | GET | ❌ | 根路径，调试用 |
| 62 | `/health` | GET | ❌ | 健康检查，调试用 |

---

## 全局统计

| 分类 | 总数 | 已对接 | 已实现未接入 | 未实现 |
|------|------|--------|-------------|--------|
| 管理员端 | 30 | 12 | 10 | 8 |
| 用户端 | 28 | 22 | 1 | 5 |
| 公共服务 | 4 | 1 | 1 | 2 |
| **合计** | **62** | **35 (56%)** | **12 (19%)** | **15 (24%)** |

## Mock 扩展（后端无对应接口）

| 函数 | 用途 | 所在模块 |
|------|------|----------|
| `mockExtensions.loginWithPassword()` | 密码登录（仅 mock 演示） | login.vue |
| `mockExtensions.loginWithSms()` | 短信登录（仅 mock 演示） | login.vue |
| `mockExtensions.sendSmsCode()` | 发送短信验证码（仅 mock 演示） | login.vue |
| `api.notification.getNotifications()` | 通知列表（后端无此模块） | messages/index.vue |
| `api.notification.clearNotifications()` | 清空通知（后端无此模块） | messages/index.vue |

## 未接入原因分析

| 未接入项 | 数量 | 原因 |
|----------|------|------|
| Conversations 聊天 | 5 | 整个模块未开发，无页面、无组件 |
| 管理员注册/删除/bootstrap | 3 | 后端存在但无前端页面 |
| 管理员个人设置 | 2 | change_password / profile 页未做 |
| 报表/举报详情 | 3 | dashboard 只做了列表，详情页未做 |
| 图片查看/健康检查/根路径 | 3 | 调试/基础设施类 |
