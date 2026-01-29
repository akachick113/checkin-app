import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'

// Server-side admin password verification
// Set ADMIN_PASSWORD_HASH in your .env.local file
// To generate hash: echo -n "your_password" | openssl dgst -sha256
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || ''

function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex')
}

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json()

    if (!password) {
      return NextResponse.json(
        { error: 'Password is required' },
        { status: 400 }
      )
    }

    // Hash the provided password and compare with stored hash
    const hashedInput = hashPassword(password)

    if (hashedInput === ADMIN_PASSWORD_HASH) {
      // Generate a simple session token (in production, use JWT)
      const sessionToken = createHash('sha256')
        .update(`${Date.now()}-${Math.random()}`)
        .digest('hex')

      // Set session cookie (valid for 8 hours)
      const response = NextResponse.json({ success: true })
      response.cookies.set('admin_session', sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 8 * 60 * 60, // 8 hours
        path: '/',
      })

      return response
    }

    return NextResponse.json(
      { error: 'Invalid password' },
      { status: 401 }
    )
  } catch (error) {
    console.error('Admin auth error:', error)
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 500 }
    )
  }
}

// Verify admin session
export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get('admin_session')

  if (sessionCookie?.value) {
    return NextResponse.json({ authenticated: true })
  }

  return NextResponse.json({ authenticated: false }, { status: 401 })
}
