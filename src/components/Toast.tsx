'use client'

import { useEffect, useState } from 'react'

interface ToastProps {
  message: string
  type?: 'success' | 'error' | 'info'
  duration?: number
  onClose: () => void
}

function ToastItem({ message, type = 'success', duration = 3000, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration)
    return () => clearTimeout(timer)
  }, [duration, onClose])

  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : '💡'
  return (
    <div className={`toast ${type}`} role="alert" aria-live="polite">
      <span className="toast__icon">{icon}</span>
      <p className="toast__msg">{message}</p>
    </div>
  )
}

export interface ToastMessage {
  id: number
  message: string
  type?: 'success' | 'error' | 'info'
}

interface ToastContainerProps {
  toasts: ToastMessage[]
  onClose: (id: number) => void
}

export function ToastContainer({ toasts, onClose }: ToastContainerProps) {
  return (
    <div className="toast-container" aria-label="Notificaciones">
      {toasts.map(t => (
        <ToastItem key={t.id} message={t.message} type={t.type} onClose={() => onClose(t.id)} />
      ))}
    </div>
  )
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  function addToast(message: string, type?: ToastMessage['type']) {
    const id = Date.now()
    setToasts(prev => [...prev, { id, message, type }])
  }

  function removeToast(id: number) {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  return { toasts, addToast, removeToast }
}
