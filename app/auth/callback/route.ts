import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const rawNext = searchParams.get('next') ?? '/'
  const redirectTarget = rawNext.startsWith('http://') || rawNext.startsWith('https://')
    ? rawNext
    : `${origin}${rawNext.startsWith('/') ? rawNext : `/${rawNext}`}`

  const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'

  const cookieStore = await cookies()

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Called from a Server Component — safe to ignore;
            // middleware will refresh the session on the next request.
          }
        },
      },
    }
  )

  // --- PKCE flow (standard OAuth / password reset / email confirm) ---
  const code = searchParams.get('code')
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(redirectTarget)
    }
    console.error('exchangeCodeForSession failed:', error.message)
  }

  // --- OTP / magic-link flow (token_hash + type) ---
  // generateLink() produces a hashed_token we pass directly to /auth/callback
  // so verifyOtp() establishes the SSR session cookies on the server.
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as
    | 'magiclink'
    | 'recovery'
    | 'invite'
    | 'email'
    | 'sms'
    | null

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
    if (!error) {
      return NextResponse.redirect(redirectTarget)
    }
    console.error('verifyOtp failed:', error.message)
  }

  // Both methods failed — redirect to an error page
  return NextResponse.redirect(`${origin}/login?error=Could+not+authenticate+user`)
}
