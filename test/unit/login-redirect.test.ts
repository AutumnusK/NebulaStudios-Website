import { describe, expect, it } from 'vitest'
import { safeRedirect } from '~/composables/useLoginRedirect/redirect'

describe('safeRedirect', () => {
  it('接受站内绝对路径', () => {
    expect(safeRedirect('/account')).toBe('/account')
    expect(safeRedirect('/account?tab=security')).toBe('/account?tab=security')
  })

  it('拒绝协议相对地址与外部 URL', () => {
    expect(safeRedirect('//evil.example')).toBe('/account')
    expect(safeRedirect('https://evil.example')).toBe('/account')
    expect(safeRedirect('account')).toBe('/account')
  })

  it('缺失或非字符串时回落账户页', () => {
    expect(safeRedirect(undefined)).toBe('/account')
    expect(safeRedirect(['/account'])).toBe('/account')
  })
})
