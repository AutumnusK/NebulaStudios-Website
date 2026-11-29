import { asApiErrorBody, type ApiClient, type ApiErrorBody } from '@nebula/api-client'

export type VoidResult = { kind: 'ok' } | { kind: 'failed', body?: ApiErrorBody }

/** 发重置码；未注册与冷却中同样 204，调用方只能提示“如果已注册”。 */
export async function requestResetCode(
  api: ApiClient,
  email: string,
  turnstileToken?: string,
): Promise<VoidResult> {
  try {
    const { error } = await api.POST('/api/auth/password/reset/request', {
      body: { email, turnstile_token: turnstileToken },
    })
    return error ? { kind: 'failed', body: asApiErrorBody(error) } : { kind: 'ok' }
  } catch {
    return { kind: 'failed' }
  }
}

/** 验码并重置；账户启用 TOTP 时须附动态码或恢复码。 */
export async function confirmReset(
  api: ApiClient,
  email: string,
  code: string,
  newPassword: string,
  totpCode?: string,
): Promise<VoidResult> {
  try {
    const { error } = await api.POST('/api/auth/password/reset/confirm', {
      body: { email, code, new_password: newPassword, totp_code: totpCode },
    })
    return error ? { kind: 'failed', body: asApiErrorBody(error) } : { kind: 'ok' }
  } catch {
    return { kind: 'failed' }
  }
}
