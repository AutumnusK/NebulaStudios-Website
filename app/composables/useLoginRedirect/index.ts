import { computed } from 'vue'
import { navigateTo, useRoute } from '#imports'
import type { components } from '@nebula/api-client'
import { useSession } from '~/composables/useSession'
import { safeRedirect } from './redirect'

type LoginUser = components['schemas']['User']

/** 登录或社交回调完成后的落点：写入 session，再跳 `redirect` 或账户页。 */
export function useLoginRedirect() {
  const route = useRoute()
  const session = useSession()
  const target = computed(() => safeRedirect(route.query.redirect))

  function complete(user: LoginUser) {
    session.setUser(user)
    void navigateTo(target.value)
  }

  async function completeFromCookie(): Promise<boolean> {
    const user = await session.load(true)
    if (!user) return false
    await navigateTo(target.value)
    return true
  }

  return { complete, completeFromCookie }
}
