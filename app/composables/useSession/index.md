# useSession

全站登录态与账户页的会话恢复。

```ts
const { user, loaded, pending, load, setUser, logout } = useSession()
```

- `load(force?)`：读 `/api/user`；401 时用 refresh cookie 续期一次再重试；失败返回 `null`
- `setUser(user)`：登录响应或社交回调已确认身份时直接写入，避免重复请求
- `logout()`：撤销全部会话并清空本地状态；access 过期时先 refresh 再重试一次，失败返回 `false`
- `user` 的类型是 `/api/user` 的 `ProfileResponse`，含派生的 `avatar_url`
- 账户页由 `middleware/auth` 调 `load()`；未登录回 `/account/login?redirect=…`
- 账户页是客户端渲染，状态通过 Nuxt `useState` 在页面间共享
