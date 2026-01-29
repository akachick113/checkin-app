'use client'

import { useState, useEffect } from 'react'
import CameraCapture from '@/components/CameraCapture'
import Feed from '@/components/Feed'
import { LogOut, Loader2, ArrowRightCircle, ArrowLeftCircle, Camera, ChevronRight } from 'lucide-react'
import { supabase } from '@/utils/supabase/client'
import imageCompression from 'browser-image-compression'
import type { Checkin, CheckinType } from '@/types/database'

export default function Home() {
  const [userName, setUserName] = useState<string | null>(null)
  const [inputName, setInputName] = useState('')
  const [checkins, setCheckins] = useState<Checkin[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [checkinType, setCheckinType] = useState<CheckinType | null>(null)
  const [error, setError] = useState<string | null>(null)

  // 1. Initial Load & Auth Check
  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserName(session?.user?.user_metadata?.display_name || session?.user?.email || null)
      if (session) fetchCheckins() // Fetch initial data if session exists
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserName(session?.user?.user_metadata?.display_name || session?.user?.email || null)
      if (session) {
        fetchCheckins()
      } else {
        setCheckins([]) // Clear checkins if logged out
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // 2. Fetch Checkins (RLS automatically filters for own data)
  const fetchCheckins = async () => {
    setLoading(true)
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    try {
      const { data, error } = await supabase
        .from('checkins')
        .select('*')
        .gte('created_at', today.toISOString())
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error
      if (data) setCheckins(data)
    } catch (error) {
      console.error('Fetch error:', error)
      setError('Không thể tải dữ liệu. Vui lòng kiểm tra kết nối internet.')
    } finally {
      setLoading(false)
    }
  }

  // 3. Subscribe to realtime changes
  useEffect(() => {
    // Only subscribe if a user is logged in
    if (!userName) {
      // If no user, ensure no active subscriptions are left
      supabase.removeAllChannels()
      return
    }

    // Subscribe to realtime changes (Cleanup previous sub if exists)
    const channel = supabase
      .channel('realtime checkins')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'checkins' }, (payload) => {
        const newCheckin = payload.new as Checkin
        // Prevent duplicates and ensure it's for the current user (if RLS doesn't handle this perfectly)
        setCheckins((prev) => {
          if (prev.some(item => item.id === newCheckin.id)) return prev
          // Optional: Add a check if newCheckin.user_id matches current user's ID if needed
          return [newCheckin, ...prev]
        })
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userName]) // Re-subscribe when userName changes (login/logout)

  // 3. Login/Logout Logic
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Construct email from simple username or use full email
      // User requested: "1 1 đi cho dễ nhớ" -> implies simple logic?
      // But user provided accounts "user1@app.com".
      // Let's assume input is Email, or we can auto-append @app.com if only number entered?
      // User said: "gửi tên từng người, hiện tại cứ để trống tên"
      // Wait, user said: "tạo 10 cái... tài khoản với password có dạng là 1 1"
      // Meaning user wants to login with "1" and pass "1".
      // So I should implement a shortcut: Input "1" -> "user1@app.com"

      let email = inputName.trim()
      if (!email.includes('@')) {
        // Shortcut: input "1" -> "user1@app.com"
        email = `user${email}@app.com`
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email,
        password: '1' // Hardcoded default pass simple '1' as requested? Or input password?
        // "tài khoản với password có dạng là 1 1" -> Account 1, Password 1.
      })

      if (error) throw error
    } catch (error) {
      alert('Đăng nhập thất bại. Vui lòng kiểm tra lại.')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUserName(null)
    setCheckins([])
    setInputName('')
    setCheckinType(null)
  }

  // 4. Capture & Upload Logic with validation and rollback
  const handleCapture = async (file: File, note: string) => {
    if (!userName || !checkinType) return

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic']
    if (!validTypes.includes(file.type) && !file.type.startsWith('image/')) {
      alert('Vui lòng chọn file ảnh hợp lệ!')
      return
    }

    // Validate file size (max 10MB before compression)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      alert('File quá lớn! Vui lòng chọn ảnh nhỏ hơn 10MB.')
      return
    }

    setUploading(true)
    let uploadedFilePath: string | null = null

    try {
      // 4a. Compress Image
      const options = {
        maxSizeMB: 0.2, // Compress to ~200KB
        maxWidthOrHeight: 1280,
        useWebWorker: true
      }
      const compressedFile = await imageCompression(file, options)

      // 4b. Upload Image
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('checkin-images')
        .upload(filePath, compressedFile)

      if (uploadError) throw uploadError
      uploadedFilePath = filePath // Track for potential rollback

      // 4c. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('checkin-images')
        .getPublicUrl(filePath)

      // 4d. Get session from server-side API
      const sessionResponse = await fetch('/api/session')
      const { session } = await sessionResponse.json()

      // 4e. Insert Record
      const { error: insertError } = await supabase
        .from('checkins')
        .insert({
          user_name: userName,
          image_url: publicUrl,
          note: note || null,
          session: session,
          type: checkinType
        })

      if (insertError) throw insertError

      alert(`${checkinType === 'checkin' ? 'Vào ca' : 'Tan ca'} thành công!`)
      setCheckinType(null) // Reset selection
      setError(null)

    } catch (error) {
      console.error('Error uploading:', error)

      // Rollback: Delete uploaded image if database insert failed
      if (uploadedFilePath) {
        try {
          await supabase.storage
            .from('checkin-images')
            .remove([uploadedFilePath])
          console.log('Rolled back uploaded image:', uploadedFilePath)
        } catch (rollbackError) {
          console.error('Rollback failed:', rollbackError)
        }
      }

      alert('Có lỗi xảy ra. Vui lòng thử lại.')
      setError('Upload thất bại')
    } finally {
      setUploading(false)
    }
  }

  if (!userName) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-zinc-50">
        <div className="w-full max-w-sm bg-white p-6 rounded-3xl shadow-xl border border-zinc-100">
          <div className="text-center mb-8 pt-4">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl mx-auto mb-4 flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <Camera size={32} />
            </div>
            <h1 className="text-2xl font-bold text-zinc-900 mb-2">Check-in Điểm Danh</h1>
            <p className="text-zinc-500 text-sm">Hệ thống quản lý chấm công hình ảnh</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4 pb-4">
            <div>
              <input
                type="text"
                placeholder="Nhập mã số nhân viên (1, 2...)"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                className="w-full p-4 border border-zinc-200 rounded-2xl bg-zinc-50 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all placeholder:text-zinc-400"
                autoFocus
              />
            </div>
            <button
              type="submit"
              disabled={!inputName.trim()}
              className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-black active:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg flex items-center justify-center gap-2 group"
            >
              Đăng nhập <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-zinc-50 pb-20">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-zinc-200 z-10 transition-all">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold border-2 border-white shadow-sm">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-zinc-400">Xin chào,</span>
              <span className="font-bold text-zinc-900 text-sm truncate max-w-[120px]">{userName}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="p-2.5 bg-zinc-100 rounded-full text-zinc-500 hover:text-red-500 hover:bg-red-50 transition-all">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-md mx-auto px-4 pt-20 space-y-8">
        {/* Actions */}
        <section>
          {!checkinType ? (
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setCheckinType('checkin')}
                className="relative group overflow-hidden flex flex-col items-center justify-center gap-3 p-6 bg-white border border-green-200 rounded-3xl shadow-sm hover:shadow-xl hover:border-green-400 transition-all active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-green-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="p-4 bg-green-100 rounded-2xl text-green-600 mb-1 group-hover:scale-110 transition-transform shadow-sm">
                  <ArrowRightCircle size={32} />
                </div>
                <div className="relative z-10 text-center">
                  <span className="block font-bold text-zinc-900 text-lg">Vào Ca</span>
                  <span className="text-xs text-zinc-400">Check-in</span>
                </div>
              </button>

              <button
                onClick={() => setCheckinType('checkout')}
                className="relative group overflow-hidden flex flex-col items-center justify-center gap-3 p-6 bg-white border border-orange-200 rounded-3xl shadow-sm hover:shadow-xl hover:border-orange-400 transition-all active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-orange-50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="p-4 bg-orange-100 rounded-2xl text-orange-600 mb-1 group-hover:scale-110 transition-transform shadow-sm">
                  <ArrowLeftCircle size={32} />
                </div>
                <div className="relative z-10 text-center">
                  <span className="block font-bold text-zinc-900 text-lg">Tan Ca</span>
                  <span className="text-xs text-zinc-400">Check-out</span>
                </div>
              </button>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="flex items-center justify-between mb-4 px-1">
                <h2 className="font-bold text-zinc-900 text-lg flex items-center gap-2">
                  {checkinType === 'checkin' ? <ArrowRightCircle className="text-green-500" /> : <ArrowLeftCircle className="text-orange-500" />}
                  {checkinType === 'checkin' ? 'Chụp ảnh Vào Ca' : 'Chụp ảnh Tan Ca'}
                </h2>
                <button
                  onClick={() => setCheckinType(null)}
                  className="text-sm font-medium text-zinc-500 hover:text-zinc-800 bg-white px-3 py-1.5 rounded-lg border border-zinc-200 shadow-sm"
                >
                  Hủy
                </button>
              </div>
              <div className="bg-white p-1 rounded-2xl border border-zinc-200 shadow-sm">
                {uploading ? (
                  <div className="w-full py-16 flex flex-col items-center justify-center gap-4 text-zinc-500">
                    <Loader2 className="animate-spin text-blue-500" size={32} />
                    <p className="text-sm font-medium">Đang nén ảnh & gửi lên...</p>
                  </div>
                ) : (
                  <CameraCapture onCapture={handleCapture} />
                )}
              </div>
            </div>
          )}
        </section>

        {/* Feed */}
        <section>
          <div className="flex items-center justify-between mb-4 px-2">
            <h2 className="font-bold text-zinc-800 text-lg">Hoạt động hôm nay</h2>
            <span className="text-xs font-bold text-zinc-500 bg-white border border-zinc-200 px-3 py-1 rounded-full shadow-sm">
              {checkins.length}
            </span>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm text-red-700 mb-2">{error}</p>
              <button
                onClick={fetchCheckins}
                className="text-sm text-red-600 font-medium hover:text-red-800 underline"
              >
                Thử lại
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-zinc-300" size={32} />
            </div>
          ) : (
            <Feed checkins={checkins} />
          )}
        </section>
      </div>
    </main>
  )
}
