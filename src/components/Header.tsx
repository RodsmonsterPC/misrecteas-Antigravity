'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import { useAuth } from './AuthProvider'

export default function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, profile, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const [search, setSearch] = useState('')

  // Cerrar menú al hacer clic fuera
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (search.trim()) {
      router.push(`/?q=${encodeURIComponent(search.trim())}`)
    }
  }

  async function handleSignOut() {
    await signOut()
    setMenuOpen(false)
    router.push('/')
  }

  const avatarLetter = profile?.name
    ? profile.name.charAt(0).toUpperCase()
    : user?.email?.charAt(0).toUpperCase() ?? 'U'

  return (
    <header className="header">
      <div className="header__inner">
        {/* Logo */}
        <Link href="/" className="header__logo">
          <span className="header__logo-icon">🍴</span>
          MisRecetas
        </Link>

        {/* Buscador central (versión header – compact) */}
        <form className="header__search-bar" onSubmit={handleSearch}>
          <span className="search-icon">🔍</span>
          <input
            type="search"
            placeholder="Buscar recetas..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Buscar recetas"
          />
        </form>

        {/* Nav */}
        <nav className="header__nav" aria-label="Navegación principal">
          <Link href="/" className={`header__nav-link${pathname === '/' ? ' active' : ''}`}>
            <span>Explorar</span>
          </Link>
          {user && (
            <Link href="/favoritos" className={`header__nav-link favorites${pathname === '/favoritos' ? ' active' : ''}`}>
              <span>❤️</span>
              <span>Mis Favoritos</span>
            </Link>
          )}
          {user && (
            <Link href="/perfil" className={`header__nav-link${pathname.startsWith('/perfil') ? ' active' : ''}`}>
              <span>Perfil</span>
            </Link>
          )}
        </nav>

        {/* Acciones */}
        <div className="header__actions">
          {user ? (
            <div className="user-menu" ref={menuRef}>
              <button
                onClick={() => setMenuOpen(v => !v)}
                aria-label="Menú de usuario"
                aria-expanded={menuOpen}
              >
                {profile?.avatar_url ? (
                  <div className="header__avatar">
                    <img src={profile.avatar_url} alt={profile.name} />
                  </div>
                ) : (
                  <div className="header__avatar-placeholder">{avatarLetter}</div>
                )}
              </button>
              {menuOpen && (
                <div className="user-menu__dropdown" role="menu">
                  <Link href="/perfil" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                    <span>👤</span> Mi Perfil
                  </Link>
                  <Link href="/receta/nueva" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                    <span>➕</span> Nueva Receta
                  </Link>
                  <div className="user-menu__divider" />
                  <button className="user-menu__item danger" onClick={handleSignOut}>
                    <span>🚪</span> Cerrar Sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="btn btn-outline btn-sm">Entrar</Link>
              <Link href="/registro" className="btn btn-primary btn-sm">Registro</Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
