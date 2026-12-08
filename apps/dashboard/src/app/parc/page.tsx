import { makeMetadata } from '../../lib/i18n/metadata'
import { parcStrings } from '../../lib/i18n/parc'
import { ParcClient } from './ParcClient'

export const dynamic = 'force-dynamic'
export const generateMetadata = makeMetadata((lang) => parcStrings(lang).metaTitle)

export default function ParcPage() {
  return <ParcClient />
}
