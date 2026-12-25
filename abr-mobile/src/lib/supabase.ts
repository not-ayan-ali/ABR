import { createClient } from '@supabase/supabase-js'
import { getDeviceId } from './deviceId'

// Values are inlined at build time from abr-mobile/.env (see .env.example).
// Only the public anon key is used here — never put a service_role key in this app.
const createLiveClient = () => {
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Supabase configuration is missing. Copy abr-mobile/.env.example to abr-mobile/.env and set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart the bundler.'
    )
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false },
    global: {
      // Attaches the device ID that the database's access rules check
      fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers || {})
        headers.set('x-device-id', await getDeviceId())
        return fetch(input, { ...init, headers })
      },
    },
  })
}

// Preview builds run on sample data. Loaded with require so that the sample data
// is left out of every other build.
const createDemoClient = () =>
  createClient('https://demo.invalid', 'demo', {
    auth: { persistSession: false },
    global: { fetch: require('../demo/backend').demoFetch },
  })

export const supabase = process.env.EXPO_PUBLIC_DEMO === '1' ? createDemoClient() : createLiveClient()
