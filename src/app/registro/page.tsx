'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useToast, ToastContainer } from '@/components/Toast'

export default function RegistroPage() {
  const router = useRouter()
  const supabase = createClient()
  const { toasts, addToast, removeToast } = useToast()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate() {
    const e: Record<string, string> = {}
    if (!name.trim()) e.name = 'El nombre es obligatorio'
    if (!email) e.email = 'El email es obligatorio'
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Email no válido'
    if (!password) e.password = 'La contraseña es obligatoria'
    else if (password.length < 6) e.password = 'Mínimo 6 caracteres'
    if (password !== confirm) e.confirm = 'Las contraseñas no coinciden'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } }
    })
    setLoading(false)
    if (error) {
      setErrors({ global: error.message })
    } else {
      addToast('¡Cuenta creada con éxito! Ya puedes iniciar sesión 🎉', 'success')
      setTimeout(() => router.push('/login'), 1000)
    }
  }

  return (
    <div className="auth-page">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="auth-card">
        {/* Imagen izquierda */}
        <div className="auth-card__image">
          <img
            src="https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800"
            alt="Cocina cálida"
          />
          <div className="auth-card__image-overlay">
            <h2 className="auth-card__image-title">Descubre sabores auténticos</h2>
            <p className="auth-card__image-subtitle">Únete a miles de apasionados por la cocina y comparte tus secretos culinarios.</p>
          </div>
        </div>

        {/* Formulario derecha */}
        <div className="auth-card__form">
          <h1 className="auth-title">Crear Cuenta</h1>
          <p className="auth-subtitle">Empieza tu viaje gastronómico hoy mismo</p>

          <form onSubmit={handleSubmit} noValidate>
            {errors.global && (
              <div className="form-error" role="alert" style={{ marginBottom: '1.6rem', fontSize: '1.4rem' }}>
                ❌ {errors.global}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">Nombre</label>
              <div className="form-input-wrap">
                <span className="form-icon">👤</span>
                <input
                  id="reg-name"
                  type="text"
                  className="form-input icon-left"
                  placeholder="Tu nombre completo"
                  value={name}
                  onChange={e => { setName(e.target.value); setErrors({}) }}
                  autoComplete="name"
                />
              </div>
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email</label>
              <div className="form-input-wrap">
                <span className="form-icon">✉️</span>
                <input
                  id="reg-email"
                  type="email"
                  className="form-input icon-left"
                  placeholder="ejemplo@correo.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setErrors({}) }}
                  autoComplete="email"
                />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">Contraseña</label>
                <div className="form-input-wrap">
                  <span className="form-icon">🔒</span>
                  <input
                    id="reg-password"
                    type="password"
                    className="form-input icon-left"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setErrors({}) }}
                    autoComplete="new-password"
                  />
                </div>
                {errors.password && <p className="form-error">{errors.password}</p>}
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">Confirmar</label>
                <div className="form-input-wrap">
                  <span className="form-icon">✅</span>
                  <input
                    id="reg-confirm"
                    type="password"
                    className="form-input icon-left"
                    placeholder="••••••••"
                    value={confirm}
                    onChange={e => { setConfirm(e.target.value); setErrors({}) }}
                    autoComplete="new-password"
                  />
                </div>
                {errors.confirm && <p className="form-error">{errors.confirm}</p>}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={loading}
              aria-busy={loading}
            >
              {loading ? <span className="spinner" style={{ width: '2rem', height: '2rem' }}></span> : ''}
              Crear Cuenta
            </button>
          </form>

          <p className="auth-footer-link">
            ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
