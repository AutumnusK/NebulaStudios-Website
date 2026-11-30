# useLoginRedirect

登录成功后的站内回跳，供口令登录、TOTP 二段与社交回调共用。

```ts
const { complete, completeFromCookie } = useLoginRedirect()
```

- `complete(user)`：把登录响应写入 `useSession`，跳转到 `?redirect=` 或 `/account`
- `completeFromCookie()`：社交回调已下发 cookie 时，先 `session.load(true)` 再跳转；失败返回 `false`
- `redirect` 只接受 `/` 开头且非 `//` 的站内路径，其余回落 `/account`
