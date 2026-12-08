import { describe, expect, it } from 'vitest'
import { estIos, invitationAffichee, type ContexteInstallation } from './installer'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'

const base: ContexteInstallation = {
  userAgent: ANDROID, maxTouchPoints: 5, installee: false, invitePossible: false, masque: false,
}

describe('installation', () => {
  it('reconnaît iPhone et iPad, y compris un iPad qui se dit Mac', () => {
    expect(estIos(IPHONE)).toBe(true)
    expect(estIos(MAC, 5)).toBe(true)
    expect(estIos(MAC, 0)).toBe(false)
    expect(estIos(ANDROID, 5)).toBe(false)
  })

  it('propose le bouton quand le navigateur sait installer', () => {
    expect(invitationAffichee({ ...base, invitePossible: true })).toBe('bouton')
  })

  it('montre l’aide écrite sur iPhone, où il n’y a pas d’invite', () => {
    expect(invitationAffichee({ ...base, userAgent: IPHONE })).toBe('aide-ios')
  })

  it('ne dit rien si déjà installée ou si le visiteur a masqué', () => {
    expect(invitationAffichee({ ...base, invitePossible: true, installee: true })).toBe('aucune')
    expect(invitationAffichee({ ...base, userAgent: IPHONE, masque: true })).toBe('aucune')
  })

  it('ne dit rien sur un navigateur qui ne sait pas installer', () => {
    expect(invitationAffichee(base)).toBe('aucune')
  })
})
