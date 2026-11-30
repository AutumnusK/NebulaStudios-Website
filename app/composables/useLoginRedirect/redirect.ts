/** 只接受站内绝对路径；`//host` 与外部 URL 一律回落账户页。 */
export function safeRedirect(raw: unknown): string {
  return typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')
    ? raw
    : '/account'
}
