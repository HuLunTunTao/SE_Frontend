## 要求

    遵循docs中的规范和接口文档.
    不允许修改docs/*中的任何文件

## Worktree 约定

需要隔离开发时，在共享目录下创建 git worktree：

```bash
cd SE_Frontend && git worktree add -b <分支名> /Users/hltt/projects/SWE_Project/code/worktree/frontend-<任务名> develop
```

使用完毕删除：
```bash
cd SE_Frontend && git worktree remove /Users/hltt/projects/SWE_Project/code/worktree/frontend-<任务名>
```

详见: `/Users/hltt/projects/SWE_Project/code/CLAUDE.md#worktree-convention`

## 添加新页面的三步注册

新增页面（如 `pages/messages/chat`）必须在 **两个文件** 中完成注册，缺一不可：

### 1. `src/pages.json` — uni-app 页面注册

在 `pages` 数组中添加页面路径，否则 uni-app 构建不会包含该页面：

```json
{
  "path": "pages/messages/chat",
  "style": {
    "navigationBarTitleText": "聊天"
  }
}
```

### 2. `src/services/router.ts` — 路由守卫白名单

项目有一个自定义路由守卫 `checkNavigation()`，所有 `navigate()` 调用都会经过它校验。
未在白名单中的路径会被拦截并弹出"页面暂未实现"。

**两步操作：**

在 `ROUTES` 常量中添加路由：
```typescript
chat: '/pages/messages/chat',
```

在 `routeDefinitions` 中添加权限定义：
```typescript
[ROUTES.chat]: { access: 'logged_in' },
```

权限级别说明：
- `'public'` — 无需登录
- `'logged_in'` — 需要登录
- `'verified'` — 需要邮箱认证
- `'admin'` — 需要管理员登录

### 3. 生命周期钩子导入注意

`onMounted` 从 `vue` 导入（当前版本 `@dcloudio/uni-app` 不导出）：
```typescript
import { onMounted, ref } from 'vue';
```

`onHide`、`onUnload`、`onShow` 从 `@dcloudio/uni-app` 导入：
```typescript
import { onHide, onShow, onUnload } from '@dcloudio/uni-app';
```

### 4. 类型注意

`UserId` 是 branded string 类型（`string & { readonly __brand: 'UserId' }`），与后端返回的 `number` 类型 `sender_id` 不兼容。在模板中使用 `String()` 转换后再比较：
```html
<view v-if="String(msg.sender_id) === myUserId">我的消息</view>
```

## API 错误处理

后端响应遵循统一的 `{ code, message, data, request_id }` 结构。前端需按端点类型区分处理空结果：

- **GET_MY_LATEST 空结果（如无申诉记录）**: 后端返回 `200` + `data: null`。这不是错误，应检查 `response.data === null`，不要用 try/catch 处理。
- **LIST 空结果**: 后端返回 `200` + `data: []`。空数组是合法响应，迭代不会报错。
- **GET_BY_ID 资源不存在**: 后端返回 `404 not_found`（如 `GET /items/:id` 传入不存在的 ID）。应当用 try/catch 或检查响应状态码处理。
- **权限错误**: 后端返回 `403 forbidden`（权限不足）或 `401 unauthorized`（未登录/令牌过期）。前端路由守卫应拦截并跳转到登录页或错误页。
- **新错误码**: 后端可能返回 `413`（请求体过大）、`415`（不支持的媒体类型）、`502`（上游服务不可用）。前端应考虑这些情况的兜底处理。
- **通用原则**: 200 响应码仅代表 HTTP 层面成功，业务逻辑仍需检查 `response.code` 和 `response.data`。非 200 的响应落在错误流程，应统一处理并提示用户。
