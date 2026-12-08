import type { Metadata } from 'next'
import { PlanClient } from './PlanClient'

export const metadata: Metadata = { title: 'Plan du camping' }

export default function PagePlan() {
  return <PlanClient />
}
