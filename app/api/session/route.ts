import { NextResponse } from 'next/server'
import type { SessionType } from '@/types/database'

// Server-side session detection based on current server time
export async function GET() {
  const now = new Date()
  const hour = now.getHours()

  let session: SessionType = 'morning'

  // Define work shifts
  // Morning: 6:00 - 12:59
  // Afternoon: 13:00 - 17:59
  // Evening: 18:00 - 5:59
  if (hour >= 6 && hour < 13) {
    session = 'morning'
  } else if (hour >= 13 && hour < 18) {
    session = 'afternoon'
  } else {
    session = 'evening'
  }

  return NextResponse.json({
    session,
    serverTime: now.toISOString(),
    hour,
  })
}
