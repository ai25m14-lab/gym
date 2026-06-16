import type { GymApi } from './types'
import { MockApi } from './mockApi'
import { SupabaseApi } from './supabaseApi'

/** Default to the mock backend unless explicitly disabled. */
export const USING_MOCK = (import.meta.env.VITE_USE_MOCK ?? 'true') !== 'false'

export const api: GymApi = USING_MOCK ? new MockApi() : new SupabaseApi()

export { MockApi } from './mockApi'
export type {
  GymApi,
  Session,
  CheckInResult,
  NewMemberInput,
  NewPlanInput,
  NewSubscriptionInput,
} from './types'
