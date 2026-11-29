# useApi

返回 `@nebula/api-client` 创建的同源 client 单例。

```ts
const api = useApi()
const { data, error } = await api.POST('/api/auth/login', {
  body: { identifier, password },
})
```

- `baseUrl` 来自 `runtimeConfig.public.apiBase`，默认空（同源）
- 前后端分离开发必须经 Cloudflare Tunnel；受限端点只认 Cloudflare 注入的 `CF-Connecting-IP`，直连 `127.0.0.1:8080` 会 500
- 不要在 client 或业务请求里写 `CF-Connecting-IP`，本地请求由 Tunnel 注入
- `__Host-` 会话 cookie 是 `SameSite=Lax`；浏览器前端与 API 必须同 site（两个 `*.trycloudflare.com` 隧道，或同一隧道按 `/api` 分流）
- client 内建 `credentials: 'include'` 与写请求的 `X-CSRF-Token` 回显（读取 `__Host-nebula_csrf`）
- 端点与类型由 `npm run codegen:api` 从后端 `ApiDoc` 生成，不手写请求路径
