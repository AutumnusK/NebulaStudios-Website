import { computed, ref, watch } from 'vue'
import { useI18n } from '#imports'
import type { ApiErrorBody } from '@nebula/api-client'
import { useApi } from '~/composables/useApi'
import { checkPassword, passwordIssueKey } from '~/utils/password'
import { classifyResetFailure } from './failure'
import { confirmReset, requestResetCode } from './requests'
import { useResetSecondFactor } from './secondFactor'

export type PasswordResetStep = 'email' | 'reset'

/** 忘记密码两步：发码 → 验证码 + 新口令；发码结果不区分账户是否存在。 */
export function usePasswordResetState() {
  const { t } = useI18n()
  const api = useApi()
  const email = ref('')
  const code = ref('')
  const password = ref('')
  const step = ref<PasswordResetStep>('email')
  const attemptedEmail = ref(false)
  const attemptedReset = ref(false)
  const pending = ref(false)
  const completed = ref(false)
  const formError = ref('')
  const serverField = ref<{ field: string; text: string } | null>(null)
  const secondFactor = useResetSecondFactor(attemptedReset, () => t('totp.invalidCode'))
  const { code: totpCode, visible: needsTotp, error: totpError } = secondFactor
  const fieldText = (field: string) =>
    serverField.value?.field === field ? serverField.value.text : ''
  const emailError = computed(() =>
    fieldText('email') || (attemptedEmail.value && !email.value.trim() ? t('forgot.emailMissing') : ''),
  )
  const codeError = computed(() =>
    fieldText('code') || (attemptedReset.value && !code.value.trim() ? t('forgot.codeMissing') : ''),
  )
  const passwordError = computed(() => {
    if (fieldText('password') || fieldText('new_password')) {
      return fieldText('password') || fieldText('new_password')
    }
    if (!attemptedReset.value) return ''
    if (!password.value.trim()) return t('forgot.passwordMissing')
    const issue = checkPassword(password.value)
    return issue ? t(passwordIssueKey(issue)) : ''
  })
  watch([email, code, password, totpCode], () => {
    serverField.value = null
    secondFactor.clearError()
    formError.value = ''
  })
  function applyFailure(body: ApiErrorBody | undefined) {
    const failure = classifyResetFailure(body)
    switch (failure.kind) {
      case 'code':
        serverField.value = { field: 'code', text: t('forgot.invalidCode') }
        return
      case 'totp':
        secondFactor.reveal(t('totp.invalidCode'))
        return
      case 'email':
        formError.value = t('forgot.emailInvalid')
        return
      case 'field':
        serverField.value = { field: failure.field, text: t(failure.key) }
        return
      case 'form':
        formError.value = t(failure.key)
    }
  }

  async function submitEmail(turnstileToken?: string) {
    attemptedEmail.value = true
    serverField.value = null
    formError.value = ''
    if (emailError.value) return
    pending.value = true
    try {
      const result = await requestResetCode(api, email.value.trim(), turnstileToken)
      if (result.kind === 'ok') step.value = 'reset'
      else applyFailure(result.body)
    } finally {
      pending.value = false
    }
  }

  async function submitReset() {
    attemptedReset.value = true
    serverField.value = null
    formError.value = ''
    if (codeError.value || passwordError.value || totpError.value) return
    pending.value = true
    try {
      const result = await confirmReset(
        api,
        email.value.trim(),
        code.value.trim(),
        password.value,
        totpCode.value.trim().toUpperCase() || undefined,
      )
      if (result.kind === 'ok') completed.value = true
      else applyFailure(result.body)
    } finally {
      pending.value = false
    }
  }

  function backToEmail() {
    step.value = 'email'
    code.value = ''
    password.value = ''
    attemptedReset.value = false
    secondFactor.reset()
    serverField.value = null
    formError.value = ''
  }

  return {
    email, code, password, totpCode, step, pending, completed, needsTotp, formError,
    emailError, codeError, passwordError, totpError, submitEmail, submitReset, backToEmail,
  }
}
