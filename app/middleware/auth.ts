import { defineNuxtRouteMiddleware, navigateTo } from '#imports'
import { useSession } from '~/composables/useSession'

/** 账户页只接受有效会话；失败回登录页并保留原路径。 */
export default defineNuxtRouteMiddleware(async (to) => {
  const user = await useSession().load()
  if (user) return
  return navigateTo({ path: '/account/login', query: { redirect: to.fullPath } })
})
