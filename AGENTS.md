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
