import type { ApiErrorBody } from '@nebula/api-client'
import { apiMessageKey, firstFieldError } from '~/utils/api-message'
import { fieldMessageKey } from '~/utils/field-message'

/** 重置确认失败的落点；TOTP 相关错误需要同时揭示第二因子输入框。 */
export type ResetFailure =
  | { kind: 'code' }
  | { kind: 'totp' }
  | { kind: 'email' }
  | { kind: 'field'; field: string; key: string }
  | { kind: 'form'; key: string }

/** 把服务端错误信封分类为表单错误落点。 */
export function classifyResetFailure(body: ApiErrorBody | undefined): ResetFailure {
  if (body?.code === 'invalid_code') return { kind: 'code' }
  if (body?.code === 'totp_required' || body?.code === 'totp_invalid') return { kind: 'totp' }
  const issue = firstFieldError(body)
  if (issue?.field === 'totp_code') return { kind: 'totp' }
  if (issue?.field === 'email') return { kind: 'email' }
  const key = issue ? fieldMessageKey(issue.code) : undefined
  if (issue && key) return { kind: 'field', field: issue.field, key }
  return { kind: 'form', key: apiMessageKey(body) }
}
