import { redirect } from 'next/navigation'

/**
 * La carte est devenue l'accueil. /carte reste pour les liens deja partages
 * et les favoris, et renvoie simplement dessus.
 */
export default function PageCarte() {
  redirect('/')
}
