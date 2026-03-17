'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useToast, ToastContainer } from '@/components/Toast'
import type { Metadata } from 'next'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const { toasts, addToast, removeToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string; global?: string }>({})

  function validate() {
    const e: typeof errors = {}
    if (!email) e.email = 'El email es obligatorio'
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Email no válido'
    if (!password) e.password = 'La contraseña es obligatoria'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      setErrors({ global: 'Email o contraseña incorrectos' })
    } else {
      addToast('¡Bienvenido de nuevo!', 'success')
      setTimeout(() => router.push('/'), 500)
    }
  }

  return (
    <div className="auth-page">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="auth-card">
        {/* Imagen izquierda */}
        <div className="auth-card__image">
          <img
            src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800"
            alt="Deliciosa ensalada fresca"
          />
          <div className="auth-card__image-overlay">
            <h2 className="auth-card__image-title">Cocina con amor</h2>
            <p className="auth-card__image-subtitle">Descubre miles de recetas caseras y comparte tus creaciones.</p>
          </div>
        </div>

        {/* Formulario derecha */}
        <div className="auth-card__form">
          <div className="auth-logo">
            <div className="auth-logo__icon">🍴</div>
            <strong className="auth-logo__name">MisRecetas</strong>
            <p className="auth-logo__tagline">Bienvenido de nuevo, chef.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {errors.global && (
              <div className="form-error" role="alert" style={{ marginBottom: '1.6rem', fontSize: '1.4rem' }}>
                ❌ {errors.global}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="login-email">Email</label>
              <div className="form-input-wrap">
                <span className="form-icon">✉️</span>
                <input
                  id="login-email"
                  type="email"
                  className={`form-input icon-left${errors.email ? ' form-input--error' : ''}`}
                  placeholder="tu@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setErrors({}) }}
                  autoComplete="email"
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
              </div>
              {errors.email && <p id="email-error" className="form-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }} htmlFor="login-password">Contraseña</label>
                <Link href="#" style={{ fontSize: '1.3rem', color: 'var(--color-primary)' }}>¿Olvidaste tu contraseña?</Link>
              </div>
              <div className="form-input-wrap">
                <span className="form-icon">🔒</span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input icon-left"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => { setPassword(e.target.value); setErrors({}) }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="form-icon-right"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.6rem' }}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={loading}
              aria-busy={loading}
            >
              {loading ? <span className="spinner" style={{ width: '2rem', height: '2rem' }}></span> : ''}
              Iniciar Sesión →
            </button>
          </form>

          <p className="auth-footer-link">
            ¿No tienes cuenta? <Link href="/registro">Regístrate</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
