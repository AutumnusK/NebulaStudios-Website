import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import type { ApiErrorBody } from '@nebula/api-client'
import { classifyResetFailure } from '~/composables/usePasswordReset/failure'
import { useResetSecondFactor } from '~/composables/usePasswordReset/secondFactor'

function errorBody(
  code: string,
  fields?: Array<{ field: string, code: string }>,
): ApiErrorBody {
  return {
    code,
    message: 'test',
    details: fields ? { fields } : undefined,
  }
}

describe('classifyResetFailure', () => {
  it('验证码与 TOTP 错误分别落到对应输入', () => {
    expect(classifyResetFailure(errorBody('invalid_code'))).toEqual({ kind: 'code' })
    expect(classifyResetFailure(errorBody('totp_required'))).toEqual({ kind: 'totp' })
    expect(classifyResetFailure(errorBody('totp_invalid'))).toEqual({ kind: 'totp' })
    expect(
      classifyResetFailure(
        errorBody('validation_failed', [{ field: 'totp_code', code: 'totp_required' }]),
      ),
    ).toEqual({ kind: 'totp' })
  })

  it('邮箱错误落到表单级，其他字段落到字段级', () => {
    expect(
      classifyResetFailure(
        errorBody('validation_failed', [{ field: 'email', code: 'invalid_email' }]),
      ),
    ).toEqual({ kind: 'email' })
    const field = classifyResetFailure(
      errorBody('validation_failed', [{ field: 'password', code: 'password_too_short' }]),
    )
    expect(field.kind).toBe('field')
  })

  it('无字段信息时回落到 api 文案键', () => {
    const failure = classifyResetFailure(errorBody('rate_limited'))
    expect(failure.kind).toBe('form')
  })
})

describe('useResetSecondFactor', () => {
  it('仅在揭示后校验空值，并可清除服务端错误', () => {
    const attempted = ref(false)
    const second = useResetSecondFactor(attempted, () => 'invalid')

    expect(second.visible.value).toBe(false)
    expect(second.error.value).toBe('')

    second.reveal()
    expect(second.visible.value).toBe(true)
    expect(second.error.value).toBe('')

    attempted.value = true
    expect(second.error.value).toBe('invalid')

    second.code.value = '123456'
    expect(second.error.value).toBe('')

    second.reveal('bad')
    expect(second.error.value).toBe('bad')
    second.clearError()
    expect(second.error.value).toBe('')

    second.reset()
    expect(second.visible.value).toBe(false)
    expect(second.code.value).toBe('')
  })
})
