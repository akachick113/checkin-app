import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { password } = body

    if (!password) {
      return NextResponse.json({ success: false, message: 'Password is required' }, { status: 400 })
    }

    // Get hash from env
    const validHash = process.env.ADMIN_PASSWORD_HASH

    if (!validHash) {
      console.error('ADMIN_PASSWORD_HASH is not set in environment variables')
      return NextResponse.json({ success: false, message: 'Server configuration error' }, { status: 500 })
    }

    // Verify password
    // In a real app we might use bcrypt, but simple SHA256 is fine for this single-password case as per guide
    const inputHash = crypto.createHash('sha256').update(password).digest('hex')

    if (inputHash === validHash) {
      // In a more complex app we would set a secure HttpOnly cookie here
      // For this simple app, we return success and let client handle state (or simple token)
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ success: false, message: 'Invalid password' }, { status: 401 })

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ success: false, message: 'Internal server error' }, { status: 500 })
  }
}
