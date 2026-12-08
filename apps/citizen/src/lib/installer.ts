/**
 * L'installation sur l'écran d'accueil : ce qui se teste, sans le navigateur.
 *
 * Chrome et Edge envoient `beforeinstallprompt` ; Safari sur iPhone n'envoie
 * rien et n'a que « Partager > Sur l'écran d'accueil », d'où l'aide écrite.
 */

export const CLE_INSTALLER_MASQUE = 'sl-installer-masque'

export function estIos(userAgent: string, maxTouchPoints = 0): boolean {
  if (/iPad|iPhone|iPod/.test(userAgent)) return true
  // iPadOS se présente comme un Mac : seul l'écran tactile le trahit.
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1
}

export interface ContexteInstallation {
  userAgent: string
  maxTouchPoints: number
  /** `display-mode: standalone` ou `navigator.standalone` : déjà installée. */
  installee: boolean
  /** L'événement `beforeinstallprompt` a été reçu. */
  invitePossible: boolean
  masque: boolean
}

export type InvitationInstaller = 'aucune' | 'bouton' | 'aide-ios'

export function invitationAffichee(c: ContexteInstallation): InvitationInstaller {
  if (c.installee || c.masque) return 'aucune'
  if (c.invitePossible) return 'bouton'
  if (estIos(c.userAgent, c.maxTouchPoints)) return 'aide-ios'
  return 'aucune'
}

export function lireMasque(): boolean {
  try {
    return window.localStorage.getItem(CLE_INSTALLER_MASQUE) === '1'
  } catch {
    return false
  }
}

export function ecrireMasque(): void {
  try {
    window.localStorage.setItem(CLE_INSTALLER_MASQUE, '1')
  } catch {
    /* navigation privée : l'invitation reviendra, ce n'est pas grave */
  }
}
