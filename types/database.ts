export type CheckinType = 'checkin' | 'checkout'
export type SessionType = 'morning' | 'afternoon' | 'evening'

export type Checkin = {
  id: string
  user_name: string
  image_url: string
  note: string | null
  created_at: string
  session: SessionType | string
  type: CheckinType | string
}
