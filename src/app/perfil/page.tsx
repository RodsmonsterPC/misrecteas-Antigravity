'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/components/AuthProvider'
import { useToast, ToastContainer } from '@/components/Toast'
import type { Recipe } from '@/lib/types'

type Tab = 'recetas' | 'favoritos' | 'editar'

export default function PerfilPage() {
  const { user, profile, loading: authLoading, refreshProfile } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  const { toasts, addToast, removeToast } = useToast()

  const [tab, setTab] = useState<Tab>('recetas')
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [favorites, setFavorites] = useState<Recipe[]>([])
  const [loadingData, setLoadingData] = useState(true)
  const [deleteModal, setDeleteModal] = useState<Recipe | null>(null)

  // Editar perfil
  const [editName, setEditName] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editPassword, setEditPassword] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  // avatarSrc: URL persistida en Supabase (se actualiza después de subir la foto)
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null)

  // Inicializar avatarSrc desde el perfil cuando esté disponible
  useEffect(() => {
    if (profile?.avatar_url) setAvatarSrc(profile.avatar_url)
  }, [profile?.avatar_url])

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return }
    if (user && profile) {
      setEditName(profile.name ?? '')
      setEditBio(profile.bio ?? '')
      setEditEmail(user.email ?? '')
      loadRecipes()
      loadFavorites()
    }
  }, [user, authLoading, profile])

  async function loadRecipes() {
    setLoadingData(true)
    const { data } = await supabase
      .from('recipes')
      .select('*, categories(*), votes(*)')
      .eq('author_id', user!.id)
      .order('created_at', { ascending: false })
    if (data) {
      setRecipes(data.map(r => ({
        ...r,
        _likes: r.votes?.filter((v: { is_like: boolean }) => v.is_like).length ?? 0,
      })))
    }
    setLoadingData(false)
  }

  async function loadFavorites() {
    const { data } = await supabase
      .from('favorites')
      .select('recipe_id, recipes(*, categories(*), votes(*))')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })
    if (data) {
      const favs = data.map(f => {
        const r = f.recipes as unknown as Recipe & { votes: { is_like: boolean }[] }
        return { ...r, _likes: r.votes?.filter(v => v.is_like).length ?? 0, _is_favorite: true }
      })
      setFavorites(favs)
    }
  }

  async function handleDeleteRecipe() {
    if (!deleteModal) return
    await supabase.from('recipes').delete().eq('id', deleteModal.id)
    setDeleteModal(null)
    addToast('Receta eliminada', 'info')
    loadRecipes()
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !user) return

    // 1. Validar formato
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      addToast('Solo se permiten imágenes JPG, PNG o WebP', 'error')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    // 2. Validar peso máximo (2MB)
    if (file.size > 2 * 1024 * 1024) {
      addToast('La imagen es muy pesada. Máximo 2MB', 'error')
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    // 3. Validar dimensiones
    const img = new Image()
    const objectUrl = URL.createObjectURL(file)

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl)
      
      if (img.width < 200 || img.height < 200) {
        addToast('La imagen es muy pequeña (mínimo 200x200 px)', 'error')
        if (fileInputRef.current) fileInputRef.current.value = ''
        return
      }

      if (img.width > 800 || img.height > 800) {
        addToast('La imagen es muy grande (máximo 800x800 px)', 'error')
        if (fileInputRef.current) fileInputRef.current.value = ''
        return
      }

      // 4. Subir si pasó validaciones
      setUploadingAvatar(true)
      const ext = file.name.split('.').pop() ?? 'jpg'
      const path = `${user.id}/avatar.${ext}`

      const { error } = await supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true, contentType: file.type })

      if (!error) {
        const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path)
        const freshUrl = `${urlData.publicUrl}?t=${Date.now()}`
        await supabase.from('profiles').update({ avatar_url: freshUrl }).eq('id', user.id)
        setAvatarSrc(freshUrl)
        await refreshProfile()
        addToast('Foto de perfil actualizada ✅', 'success')
      } else {
        console.error('Error subiendo avatar:', error.message)
        addToast('No se pudo subir la imagen. Intenta de nuevo.', 'error')
      }
      setUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      addToast('El archivo no es una imagen válida', 'error')
      if (fileInputRef.current) fileInputRef.current.value = ''
    }

    img.src = objectUrl
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setSavingProfile(true)
    await supabase.from('profiles').update({ name: editName, bio: editBio }).eq('id', user.id)
    if (editEmail && editEmail !== user.email) {
      await supabase.auth.updateUser({ email: editEmail })
    }
    if (editPassword) {
      await supabase.auth.updateUser({ password: editPassword })
    }
    await refreshProfile()
    setSavingProfile(false)
    addToast('Perfil actualizado correctamente', 'success')
    setEditPassword('')
  }

  if (authLoading || loadingData) return <div className="page-wrapper"><div className="spinner-center"><span className="spinner" aria-label="Cargando perfil"></span></div></div>
  if (!user || !profile) return null

  const initial = profile.name?.charAt(0).toUpperCase() ?? 'U'

  return (
    <div className="page-wrapper">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="container">
        {/* Cabecera del perfil */}
        <div className="profile-header">
          <div className="profile-avatar-wrap">
            {avatarSrc ? (
              <img src={avatarSrc} alt={profile.name} className="profile-avatar" />
            ) : (
              <div className="profile-avatar-placeholder">{initial}</div>
            )}
            <button
              className="profile-avatar-edit"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingAvatar}
              aria-label="Cambiar foto de perfil"
              title="Cambiar foto de perfil"
            >
              {uploadingAvatar ? '⏳' : '📷'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleAvatarChange}
              aria-hidden="true"
            />
          </div>
          <div style={{ flex: 1 }}>
            <div className="profile-info__name">
              {profile.name}
              <Link href="/receta/nueva" className="btn btn-primary btn-sm">
                ➕ Crear Nueva Receta
              </Link>
            </div>
            <p className="profile-info__bio">{profile.bio || 'Sin descripción aún'}</p>
            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat__value">{recipes.length}</span>
                <span className="profile-stat__label">Recetas</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat__value">{favorites.length}</span>
                <span className="profile-stat__label">Favoritas</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="profile-tabs" role="tablist">
          <button
            role="tab"
            className={`profile-tab${tab === 'recetas' ? ' active' : ''}`}
            onClick={() => setTab('recetas')}
            aria-selected={tab === 'recetas'}
          >📋 Mis Recetas</button>
          <button
            role="tab"
            className={`profile-tab${tab === 'favoritos' ? ' active' : ''}`}
            onClick={() => setTab('favoritos')}
            aria-selected={tab === 'favoritos'}
          >❤️ Mis Favoritas</button>
          <button
            role="tab"
            className={`profile-tab${tab === 'editar' ? ' active' : ''}`}
            onClick={() => setTab('editar')}
            aria-selected={tab === 'editar'}
          >⚙️ Editar Perfil</button>
        </div>

        {/* Tab: Mis Recetas */}
        {tab === 'recetas' && (
          <div role="tabpanel">
            <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>Recetas Publicadas</h2>
            {recipes.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state__icon">👨‍🍳</p>
                <h3 className="empty-state__title">Aún no has publicado recetas</h3>
                <p className="empty-state__text">¡Comparte tus creaciones con la comunidad!</p>
                <Link href="/receta/nueva" className="btn btn-primary" style={{ marginTop: '1.6rem' }}>Crear mi primera receta</Link>
              </div>
            ) : (
              <div className="profile-recipes-grid">
                {recipes.map(recipe => (
                  <article key={recipe.id} className="profile-recipe-card">
                    <div className="profile-recipe-card__actions">
                      <Link href={`/receta/${recipe.id}/editar`} className="profile-recipe-card__action-btn edit" aria-label={`Editar ${recipe.title}`} title="Editar">✏️</Link>
                      <button className="profile-recipe-card__action-btn delete" onClick={() => setDeleteModal(recipe)} aria-label={`Eliminar ${recipe.title}`} title="Eliminar">🗑️</button>
                    </div>
                    <Link href={`/receta/${recipe.id}`}>
                      <img
                        src={recipe.image_url || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=500'}
                        alt={recipe.title}
                        className="profile-recipe-card__image"
                        loading="lazy"
                      />
                      <div className="profile-recipe-card__body">
                        <h3 className="profile-recipe-card__title">{recipe.title}</h3>
                        <div className="profile-recipe-card__meta">
                          <span>🕐 {recipe.prep_time} min · {recipe.difficulty}</span>
                          <span className={`badge ${recipe.is_published ? 'badge-public' : 'badge-draft'}`}>
                            {recipe.is_published ? 'PÚBLICO' : 'BORRADOR'}
                          </span>
                        </div>
                        <div style={{ marginTop: '0.6rem', fontSize: '1.3rem' }}>⭐ {recipe._likes ?? 0} likes</div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Favoritas */}
        {tab === 'favoritos' && (
          <div role="tabpanel">
            <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>Mis Recetas Favoritas</h2>
            {favorites.length === 0 ? (
              <div className="empty-state">
                <p className="empty-state__icon">💔</p>
                <h3 className="empty-state__title">No tienes favoritas aún</h3>
                <Link href="/" className="btn btn-primary" style={{ marginTop: '1.6rem' }}>Explorar recetas</Link>
              </div>
            ) : (
              <div className="profile-recipes-grid">
                {favorites.map(recipe => (
                  <article key={recipe.id} className="profile-recipe-card">
                    <Link href={`/receta/${recipe.id}`}>
                      <img
                        src={recipe.image_url || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=500'}
                        alt={recipe.title}
                        className="profile-recipe-card__image"
                        loading="lazy"
                      />
                      <div className="profile-recipe-card__body">
                        <h3 className="profile-recipe-card__title">{recipe.title}</h3>
                        <div className="profile-recipe-card__meta">
                          <span>🕐 {recipe.prep_time} min</span>
                          <span>❤️ {recipe._likes} likes</span>
                        </div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Editar Perfil */}
        {tab === 'editar' && (
          <div role="tabpanel">
            <form onSubmit={handleSaveProfile}>
              <div className="profile-edit-section">
                <h2 className="profile-edit-section__title">Información Personal</h2>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-name">Nombre</label>
                  <input id="edit-name" type="text" className="form-input" value={editName} onChange={e => setEditName(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-bio">Biografía</label>
                  <textarea id="edit-bio" className="form-textarea" value={editBio} onChange={e => setEditBio(e.target.value)} placeholder="Cuéntanos quién eres y tu pasión por la cocina..." />
                </div>
              </div>
              <div className="profile-edit-section">
                <h2 className="profile-edit-section__title">Cuenta</h2>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-email">Email</label>
                  <input id="edit-email" type="email" className="form-input" value={editEmail} onChange={e => setEditEmail(e.target.value)} autoComplete="email" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-password">Nueva Contraseña (opcional)</label>
                  <input id="edit-password" type="password" className="form-input" value={editPassword} onChange={e => setEditPassword(e.target.value)} placeholder="Dejar en blanco para no cambiar" autoComplete="new-password" />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary btn-lg" disabled={savingProfile}>
                  {savingProfile ? <span className="spinner" style={{ width: '1.8rem', height: '1.8rem' }}></span> : ''}
                  💾 Guardar cambios
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Modal eliminar receta */}
      {deleteModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
          <div className="modal">
            <h2 className="modal__title" id="delete-modal-title">¿Eliminar receta?</h2>
            <p className="modal__body">
              ¿Estás seguro de que quieres eliminar <strong>&quot;{deleteModal.title}&quot;</strong>? Esta acción no se puede deshacer.
            </p>
            <div className="modal__actions">
              <button className="btn btn-outline" onClick={() => setDeleteModal(null)}>Cancelar</button>
              <button className="btn btn-danger" onClick={handleDeleteRecipe}>Sí, eliminar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
