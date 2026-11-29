# 0018 OAuth 公共客户端

## Status

Accepted

## Context

OAuth Provider 已强制 PKCE S256、精确 `redirect_uri` 与授权码单次消费，但 token 端点只接受带 `client_secret` 的机密客户端：
`oauth_clients.secret_hash` 为 NULL 时一律 401。浏览器 SPA、桌面与移动应用无法安全保存 secret，因而无法接入。

## Decision

1. 配置项 `OAuthClientSeed.secret` 缺省或空串表示公共客户端；启动时不哈希 secret，`oauth_clients.secret_hash` 存空串。
2. `find_client_secret` 把空串归一为 `None`；token 端点对公共客户端只接受 `client_id`，携带任何非空 `client_secret` 一律 401。
3. 公共客户端与机密客户端共用授权码、PKCE、refresh 轮转与撤销路径；授权码兑换仍强制 S256，不接受 `plain`。
4. 公共客户端不新增认证强度：安全性由 PKCE、精确回跳、短授权码 TTL、refresh 轮转与按 `CF-Connecting-IP` 限流承担。

## Consequences

- 客户端配置文件可省略 `secret`；省略即公共客户端，不存在“忘记配置 secret 仍按机密客户端运行”的降级。
- 公共客户端的 token 请求不再有 secret 校验成本，但仍执行哑哈希以对齐未知 client 的时序。
- 公共客户端的 refresh token 若泄露，攻击者只需 `client_id` 即可轮转；这是公共客户端的固有边界，需配合短 refresh TTL 或绑定设备能力。
- 机密客户端行为不变。
