# 后端 API 错误处理指南

## 错误响应格式

所有 API 错误响应统一为：
```json
{
  "code": 400,
  "message": "invalid_params",
  "data": {},
  "request_id": "..."
}
```

## 常见场景处理

### 空结果（正常业务逻辑，不是错误）

```typescript
// GET /appeals/latest — 用户从未提交申诉
// 响应: 200 { data: null }
const response = await appealApi.getLatestAppeal();
if (response.data === null) {
  // 无申诉记录，显示空状态
}
```

```typescript
// GET /conversations — 无会话
// 响应: 200 { data: { list: [], pagination: { total: 0 } } }
const response = await conversationApi.listConversations();
// response.data.list 为空数组，正常渲染空列表
```

### 资源不存在（404）

```typescript
// GET /items/:id — 商品不存在或已下架
try {
  const response = await itemApi.getItemDetail(id);
} catch (err) {
  if (err instanceof ApiRequestError && err.statusCode === 404) {
    // 商品不存在
  }
}
```

### 权限错误（401/403）

- 401: 未登录或 token 过期 — 框架自动跳转登录页
- 403: 权限不足或账号被封禁 — 显示禁止访问提示

### 新增错误码

后端 v2 新增了以下状态码，前端应正确处理：
- 413 Payload Too Large — 图片超过大小限制
- 415 Unsupported Media Type — 不支持的图片格式
- 502 Bad Gateway — AI 服务异常
