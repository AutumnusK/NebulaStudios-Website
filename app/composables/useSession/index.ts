import { useState } from '#imports'
import type { components } from '@nebula/api-client'
import { useApi } from '~/composables/useApi'

/** 当前会话资料；`avatar_url` 由 `/api/user` 派生。 */
export type SessionUser = components['schemas']['ProfileResponse']

/**
 * 全站登录态：先读 `/api/user`，access 过期时用 refresh cookie 续期一次。
 * 账户页为客户端渲染，状态由 Nuxt `useState` 在页面间共享。
 */
export function useSession() {
  const api = useApi()
  const user = useState<SessionUser | null>('sessionUser', () => null)
  const loaded = useState<boolean>('sessionLoaded', () => false)
  const pending = useState<boolean>('sessionPending', () => false)

  async function load(force = false): Promise<SessionUser | null> {
    if (loaded.value && !force) return user.value
    if (pending.value) return user.value
    pending.value = true
    try {
      const profile = await api.GET('/api/user')
      if (profile.data) return (user.value = profile.data)
      if (profile.response.status !== 401) return (user.value = null)
      const refreshed = await api.POST('/api/auth/refresh')
      if (refreshed.error) return (user.value = null)
      const retry = await api.GET('/api/user')
      return (user.value = retry.data ?? null)
    } catch {
      user.value = null
      return null
    } finally {
      loaded.value = true
      pending.value = false
    }
  }

  /** 登录响应或社交回调已确认身份时直接写入，避免再请求一次资料。 */
  function setUser(next: SessionUser | null) {
    user.value = next
    loaded.value = true
  }

  /** 登出；access 已过期时先用 refresh 续期再撤销，失败保留当前状态。 */
  async function logout(): Promise<boolean> {
    pending.value = true
    try {
      let { error } = await api.POST('/api/auth/logout')
      if (error?.code === 'unauthorized') {
        const refreshed = await api.POST('/api/auth/refresh')
        if (refreshed.error) return false
        error = (await api.POST('/api/auth/logout')).error
      }
      if (error && error.code !== 'unauthorized') return false
      setUser(null)
      return true
    } catch {
      return false
    } finally {
      pending.value = false
    }
  }

  return { user, loaded, pending, load, setUser, logout }
}
