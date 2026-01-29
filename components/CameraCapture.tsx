'use client'

import { useState, useRef } from 'react'
import { Camera, Upload, X } from 'lucide-react'
import Image from 'next/image'

type CameraCaptureProps = {
    onCapture: (file: File, note: string) => void
}

export default function CameraCapture({ onCapture }: CameraCaptureProps) {
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [file, setFile] = useState<File | null>(null)
    const [note, setNote] = useState('')
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setFile(file)
            const reader = new FileReader()
            reader.onloadend = () => {
                setImagePreview(reader.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const handleSubmit = () => {
        if (file) {
            onCapture(file, note)
            // Reset
            setImagePreview(null)
            setFile(null)
            setNote('')
        }
    }

    const handleRemove = () => {
        setImagePreview(null)
        setFile(null)
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    if (imagePreview) {
        return (
            <div className="w-full bg-white p-4 rounded-xl shadow-sm border border-zinc-200">
                <div className="relative w-full aspect-video rounded-lg overflow-hidden mb-4 bg-zinc-100">
                    <Image
                        src={imagePreview}
                        alt="Preview"
                        fill
                        className="object-cover"
                    />
                    <button
                        onClick={handleRemove}
                        className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70"
                    >
                        <X size={20} />
                    </button>
                </div>

                <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Thêm ghi chú công việc..."
                    className="w-full p-3 border border-zinc-200 rounded-lg mb-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                />

                <button
                    onClick={handleSubmit}
                    className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold flex items-center justify-center gap-2 hover:bg-blue-700 active:bg-blue-800 transition-colors"
                >
                    <Upload size={20} />
                    Gửi Check-in
                </button>
            </div>
        )
    }

    return (
        <div className="w-full">
            <input
                type="file"
                accept="image/*"
                capture="environment" // Prefer rear camera on mobile
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileChange}
            />
            <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 bg-white border-2 border-dashed border-zinc-300 rounded-xl text-zinc-500 flex flex-col items-center justify-center gap-2 hover:border-blue-500 hover:text-blue-600 transition-colors active:bg-zinc-50"
            >
                <div className="p-3 bg-zinc-100 rounded-full text-zinc-600">
                    <Camera size={24} />
                </div>
                <span className="font-medium">Chạm để chụp ảnh</span>
            </button>
        </div>
    )
}
