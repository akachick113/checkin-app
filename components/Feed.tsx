'use client'

import Image from 'next/image'
import { Clock } from 'lucide-react'
import type { Checkin } from '@/types/database'

type FeedProps = {
    checkins: Checkin[]
}

export default function Feed({ checkins }: FeedProps) {
    if (checkins.length === 0) {
        return (
            <div className="text-center py-10 text-zinc-400">
                <p>Chưa có ai check-in hôm nay.</p>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {checkins.map((item) => (
                <div key={item.id} className="bg-white rounded-xl shadow-sm border border-zinc-100 overflow-hidden">
                    <div className="p-3 flex items-center justify-between border-b border-zinc-50">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">
                                {item.user_name.charAt(0).toUpperCase()}
                            </div>
                            <div className="flex flex-col">
                                <span className="font-semibold text-sm text-zinc-900 leading-tight">{item.user_name}</span>
                                <span className={`text-[10px] font-bold uppercase w-fit px-1.5 py-0.5 rounded-sm ${item.type === 'checkout'
                                        ? 'bg-orange-100 text-orange-700'
                                        : 'bg-green-100 text-green-700'
                                    }`}>
                                    {item.type === 'checkout' ? 'Tan Ca' : 'Vào Ca'}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-zinc-400">
                            <Clock size={12} />
                            <span>{new Date(item.created_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                    </div>

                    <div className="relative w-full aspect-video bg-zinc-100">
                        <Image
                            src={item.image_url}
                            alt={`Checkin by ${item.user_name}`}
                            fill
                            className="object-cover"
                        />
                    </div>

                    {item.note && (
                        <div className="p-3 text-sm text-zinc-700 bg-zinc-50/50">
                            <span className="font-medium text-zinc-900 mr-1">Ghi chú:</span>
                            {item.note}
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}
