import { computed, ref, type Ref } from 'vue'

/**
 * 密码重置的第二因子输入。
 * 服务端对启用 TOTP 的账户返回 `totp_required` 或 `totp_invalid` 时显示输入框；
 * 动态码与恢复码共用同一字段。
 */
export function useResetSecondFactor(attempted: Ref<boolean>, invalidText: () => string) {
  const code = ref('')
  const visible = ref(false)
  const serverError = ref('')
  const error = computed(() => {
    if (serverError.value) return serverError.value
    return visible.value && attempted.value && !code.value.trim() ? invalidText() : ''
  })

  function reveal(message = '') {
    visible.value = true
    serverError.value = message
  }

  function clearError() {
    serverError.value = ''
  }

  function reset() {
    code.value = ''
    visible.value = false
    serverError.value = ''
  }

  return { code, visible, error, reveal, clearError, reset }
}
