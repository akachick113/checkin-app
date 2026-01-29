'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/utils/supabase/client'
import { Trash2, Loader2, ArrowLeft, Download, Database, Settings, RefreshCw, X } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import * as XLSX from 'xlsx'
import type { Checkin } from '@/types/database'

export default function AdminPage() {
    const [isAuthenticated, setIsAuthenticated] = useState(false)
    const [password, setPassword] = useState('')
    const [checkins, setCheckins] = useState<Checkin[]>([])
    const [loading, setLoading] = useState(false)
    const [cleanupDays, setCleanupDays] = useState(30)
    const [isCleaning, setIsCleaning] = useState(false)
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
    const [filterType, setFilterType] = useState('all') // 'all' | 'checkin' | 'checkout'
    const [viewImage, setViewImage] = useState<string | null>(null)
    const [showSettings, setShowSettings] = useState(false)
    const [authLoading, setAuthLoading] = useState(true)

    // Check authentication on mount
    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (isAuthenticated) {
            fetchCheckins()
            autoCleanup()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAuthenticated, selectedDate, filterType])

    const checkAuth = async () => {
        try {
            const response = await fetch('/api/admin/auth')
            if (response.ok) {
                setIsAuthenticated(true)
            }
        } catch (error) {
            console.error('Auth check failed:', error)
        } finally {
            setAuthLoading(false)
        }
    }

    // Handle ESC key to close modal
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setViewImage(null)
        }

        if (viewImage) {
            window.addEventListener('keydown', handleEsc)
        }

        return () => window.removeEventListener('keydown', handleEsc)
    }, [viewImage])

    // Lazy Cleanup: Runs silently on login
    const autoCleanup = async () => {
        try {
            await supabase.rpc('delete_old_checkins', { days_to_keep: 7 })
            console.log('Auto-cleanup executed (Retention: 7 days)')
        } catch (e) {
            console.error('Auto cleanup failed. Maybe RPC not set?', e)
        }
    }

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            })

            const data = await res.json()

            if (res.ok && data.success) {
                setIsAuthenticated(true)
            } else {
                alert(data.message || 'Sai mật khẩu!')
            }
        } catch {
            alert('Lỗi kết nối. Vui lòng thử lại.')
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        try {
            await fetch('/api/admin/logout', { method: 'POST' })
            setIsAuthenticated(false)
            setPassword('')
        } catch (error) {
            console.error('Logout error:', error)
        }
    }

    const fetchCheckins = async () => {
        setLoading(true)

        try {
            // Build query params
            const params = new URLSearchParams()
            params.append('date', selectedDate)
            if (filterType !== 'all') {
                params.append('type', filterType)
            }

            // Fetch from Server-side API (Bypasses RLS)
            const res = await fetch(`/api/admin/checkins?${params.toString()}`)
            if (!res.ok) throw new Error('API Error')

            const data = await res.json()
            if (data) setCheckins(data)
        } catch (error) {
            console.error('Fetch error:', error)
            alert('Không thể tải dữ liệu.')
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (id: string, imageUrl: string) => {
        if (!confirm('Bạn chắc chắn muốn xóa không?')) return

        try {
            // 1. Delete from Storage
            const fileName = imageUrl.split('/').pop()
            if (fileName) {
                await supabase.storage
                    .from('checkin-images')
                    .remove([fileName])
            }

            // 2. Delete from Database
            const { error } = await supabase
                .from('checkins')
                .delete()
                .eq('id', id)

            if (error) throw error

            setCheckins(checkins.filter(c => c.id !== id))
            alert('Đã xóa thành công!')

        } catch (error) {
            console.error('Error deleting:', error)
            alert('Lỗi khi xóa.')
        }
    }

    const handleCreateCleanup = async () => {
        if (!confirm(`Bạn có chắc muốn XÓA TOÀN BỘ dữ liệu cũ hơn ${cleanupDays} ngày không? Hành động này không thể hoàn tác!`)) return

        setIsCleaning(true)
        try {
            const { data, error } = await supabase.rpc('delete_old_checkins', { days_to_keep: cleanupDays })
            if (error) throw error

            // data is the count of deleted rows
            if (data === 0) {
                alert(`Không có dữ liệu nào cũ hơn ${cleanupDays} ngày để xóa.`)
            } else {
                alert(`Dọn dẹp thành công! Đã xóa ${data} bản ghi cũ.`)
                fetchCheckins() // Reload list
            }
        } catch (e) {
            console.error(e)
            alert('Lỗi dọn dẹp. Vui lòng kiểm tra lại Script SQL.')
        } finally {
            setIsCleaning(false)
        }
    }

    const handleExport = () => {
        const ws = XLSX.utils.json_to_sheet(checkins.map(c => ({
            'Người check-in': c.user_name,
            'Loại': c.type === 'checkout' ? 'Tan Ca' : 'Vào Ca',
            'Thời gian': new Date(c.created_at).toLocaleString('vi-VN'),
            'Ghi chú': c.note,
            'Link Ảnh': c.image_url
        })))
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, "ChamCong")
        XLSX.writeFile(wb, `ChamCong_${new Date().toISOString().split('T')[0]}.xlsx`)
    }

    if (authLoading) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-zinc-50">
                <Loader2 className="animate-spin text-zinc-400" size={32} />
            </main>
        )
    }

    if (!isAuthenticated) {
        return (
            <main className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
                <div className="w-full max-w-sm bg-white p-8 rounded-2xl shadow-xl border border-zinc-100">
                    <h1 className="text-2xl font-bold mb-2 text-center text-zinc-800">Admin Panel</h1>
                    <p className="text-zinc-500 text-center text-sm mb-6">Đăng nhập để quản lý</p>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <input
                            type="password"
                            placeholder="Nhập mật khẩu quản trị"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={authLoading}
                            className="w-full p-3 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-zinc-400 disabled:opacity-50"
                            autoFocus
                        />
                        <button
                            type="submit"
                            disabled={authLoading || !password}
                            className="w-full bg-zinc-900 text-white py-3 rounded-xl font-bold hover:bg-black transition-colors shadow-lg shadow-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {authLoading ? (
                                <>
                                    <Loader2 className="animate-spin" size={18} />
                                    Đang xác thực...
                                </>
                            ) : (
                                'Đăng nhập'
                            )}
                        </button>
                        <div className="text-center mt-4">
                            <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-800 transition-colors">← Quay lại trang chính</Link>
                        </div>
                    </form>
                </div>
            </main>
        )
    }

    return (
        <main className="min-h-screen bg-zinc-50 p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-6">

                {/* 1. Navbar / Top Stats */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-zinc-100 shadow-sm">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="p-2 bg-zinc-100 rounded-full hover:bg-zinc-200 text-zinc-600 transition-colors">
                            <ArrowLeft size={20} />
                        </Link>
                        <div>
                            <h1 className="text-xl font-bold text-zinc-900">Quản lý Chấm công</h1>
                            <p className="text-xs text-zinc-500">
                                Hôm nay: <span className="font-medium text-blue-600">{new Date().toLocaleDateString('vi-VN')}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={() => setShowSettings(!showSettings)}
                            className={`p-2 rounded-lg border flex items-center gap-2 text-sm font-medium transition-colors ${showSettings ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-zinc-200 hover:bg-zinc-50'}`}
                        >
                            <Settings size={18} />
                            <span className="hidden md:inline">Cài đặt</span>
                        </button>
                        <button
                            onClick={handleExport}
                            className="px-4 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm font-bold hover:bg-green-100 flex items-center gap-2 transition-colors"
                        >
                            <Download size={18} /> <span className="hidden md:inline">Xuất Excel</span>
                        </button>
                        <button
                            onClick={handleLogout}
                            className="p-2 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
                            aria-label="Đăng xuất"
                            title="Đăng xuất"
                        >
                            <ArrowLeft size={18} />
                        </button>
                    </div>
                </div>

                {/* 2. Settings Panel (Collapsible) */}
                {showSettings && (
                    <div className="bg-white p-6 rounded-xl border border-blue-100 shadow-sm animate-in slide-in-from-top-2">
                        <div className="flex items-center gap-2 mb-4 text-blue-800">
                            <Database size={20} />
                            <h3 className="font-bold">Quản lý Dung lượng & Dọn dẹp</h3>
                        </div>
                        <div className="flex flex-col md:flex-row items-end gap-4">
                            <div className="w-full md:w-auto">
                                <label className="block text-xs font-medium text-zinc-500 mb-1">Xóa dữ liệu cũ hơn (ngày)</label>
                                <input
                                    type="number"
                                    min="0"
                                    value={cleanupDays}
                                    onChange={(e) => setCleanupDays(parseInt(e.target.value))}
                                    className="p-2 border border-zinc-300 rounded-lg w-full md:w-48 focus:ring-2 focus:ring-blue-500 outline-none"
                                />
                            </div>
                            <button
                                onClick={handleCreateCleanup}
                                disabled={isCleaning}
                                className="px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg font-semibold hover:bg-red-100 disabled:opacity-50 flex items-center gap-2 transition-colors"
                            >
                                {isCleaning ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
                                Dọn dẹp ngay
                            </button>
                        </div>
                        <p className="text-xs text-zinc-400 mt-3 italic">
                            *Hệ thống tự động xóa bản ghi cũ hơn 7 ngày khi Admin đăng nhập.
                        </p>
                    </div>
                )}

                {/* 3. Filters & Main Content */}
                <div className="bg-white rounded-xl shadow-sm border border-zinc-200 overflow-hidden min-h-[500px]">
                    {/* Filter Bar */}
                    <div className="p-4 border-b border-zinc-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-50/50">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-2 bg-white px-3 py-2 border border-zinc-200 rounded-lg shadow-sm">
                                <span className="text-xs font-semibold text-zinc-400 uppercase">Ngày:</span>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => setSelectedDate(e.target.value)}
                                    className="text-sm bg-transparent outline-none font-medium text-zinc-700"
                                />
                            </div>

                            <div className="flex bg-zinc-100 p-1 rounded-lg border border-zinc-200">
                                <button
                                    onClick={() => setFilterType('all')}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filterType === 'all' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'
                                        }`}
                                >
                                    Tất cả
                                </button>
                                <button
                                    onClick={() => setFilterType('checkin')}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filterType === 'checkin' ? 'bg-white text-green-700 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'
                                        }`}
                                >
                                    Vào Ca
                                </button>
                                <button
                                    onClick={() => setFilterType('checkout')}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${filterType === 'checkout' ? 'bg-white text-orange-700 shadow-sm' : 'text-zinc-500 hover:text-zinc-700'
                                        }`}
                                >
                                    Tan Ca
                                </button>
                            </div>
                        </div>

                        <button
                            onClick={fetchCheckins}
                            className="p-2 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 rounded-lg transition-colors"
                            title="Làm mới danh sách"
                        >
                            <RefreshCw size={20} />
                        </button>
                    </div>

                    {/* Data Table */}
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
                            <Loader2 className="animate-spin mb-2" size={32} />
                            <p className="text-sm">Đang tải dữ liệu...</p>
                        </div>
                    ) : checkins.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-zinc-400">
                            <Image
                                src="/window.svg" // Fallback placeholder if available, or just icon
                                width={64} height={64} alt="Empty" className="opacity-20 mb-4 grayscale"
                            />
                            <p>Không tìm thấy dữ liệu nào.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-zinc-50/50 border-b border-zinc-100 text-xs uppercase text-zinc-500 font-bold tracking-wider">
                                    <tr>
                                        <th className="p-4">Thời gian</th>
                                        <th className="p-4">Loại</th>
                                        <th className="p-4">Nhân viên</th>
                                        <th className="p-4">Ảnh</th>
                                        <th className="p-4">Ghi chú</th>
                                        <th className="p-4 text-right">Hành động</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-50">
                                    {checkins.map((item) => (
                                        <tr key={item.id} className="hover:bg-blue-50/30 transition-colors group">
                                            <td className="p-4 text-zinc-600 whitespace-nowrap font-variant-numeric tabular-nums">
                                                {new Date(item.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                                <span className="text-zinc-400 text-xs ml-1 block">{new Date(item.created_at).toLocaleDateString('vi-VN')}</span>
                                            </td>
                                            <td className="p-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${item.type === 'checkout'
                                                    ? 'bg-orange-50 text-orange-700 border-orange-100'
                                                    : 'bg-green-50 text-green-700 border-green-100'
                                                    }`}>
                                                    {item.type === 'checkout' ? 'Tan Ca' : 'Vào Ca'}
                                                </span>
                                            </td>
                                            <td className="p-4 font-semibold text-zinc-900">
                                                {item.user_name}
                                            </td>
                                            <td className="p-4">
                                                <div
                                                    className="relative w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 cursor-zoom-in hover:ring-2 hover:ring-blue-500 transition-all shadow-sm"
                                                    onClick={() => setViewImage(item.image_url)}
                                                >
                                                    <Image src={item.image_url} alt="img" fill className="object-cover" />
                                                </div>
                                            </td>
                                            <td className="p-4 text-zinc-600 max-w-xs break-words">
                                                {item.note || <span className="text-zinc-300 italic">No note</span>}
                                            </td>
                                            <td className="p-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => handleDelete(item.id, item.image_url)}
                                                    className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Xóa bản ghi này"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Image Modal */}
            {viewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/95 p-4 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setViewImage(null)}
                >
                    <div className="relative max-w-5xl max-h-[90vh] w-full h-full flex items-center justify-center">
                        <Image
                            src={viewImage}
                            alt="Full view"
                            fill
                            className="object-contain"
                            priority
                        />
                        <button
                            className="absolute top-4 right-4 text-zinc-400 hover:text-white bg-black/50 hover:bg-black/70 p-2 rounded-full transition-colors"
                            onClick={() => setViewImage(null)}
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>
            )}
        </main>
    )
}
