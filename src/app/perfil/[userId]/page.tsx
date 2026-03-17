'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/components/AuthProvider'
import RecipeCard from '@/components/RecipeCard'
import type { Profile, Recipe } from '@/lib/types'

export default function UserProfilePage() {
  const { userId } = useParams() as { userId: string }
  const { user } = useAuth()
  const supabase = createClient()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (userId) loadProfile()
  }, [userId, user])

  async function loadProfile() {
    setLoading(true)
    const [profileRes, recipesRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('recipes')
        .select('*, categories(*), votes(*), favorites(*)')
        .eq('author_id', userId)
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
    ])
    if (profileRes.data) setProfile(profileRes.data)
    if (recipesRes.data) {
      setRecipes(recipesRes.data.map(r => ({
        ...r,
        _likes: r.votes?.filter((v: { is_like: boolean }) => v.is_like).length ?? 0,
        _dislikes: r.votes?.filter((v: { is_like: boolean }) => !v.is_like).length ?? 0,
        _is_favorite: user ? r.favorites?.some((f: { user_id: string }) => f.user_id === user.id) : false,
      })))
    }
    setLoading(false)
  }

  if (loading) return <div className="page-wrapper"><div className="spinner-center"><span className="spinner" aria-label="Cargando perfil"></span></div></div>
  if (!profile) return <div className="page-wrapper"><div className="container"><div className="empty-state"><p className="empty-state__title">Usuario no encontrado</p></div></div></div>

  const initial = profile.name?.charAt(0).toUpperCase() ?? 'U'

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="profile-header">
          <div className="profile-avatar-wrap">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={profile.name} className="profile-avatar" />
            ) : (
              <div className="profile-avatar-placeholder">{initial}</div>
            )}
          </div>
          <div>
            <div className="profile-info__name">{profile.name}</div>
            <p className="profile-info__bio">{profile.bio || 'Sin descripción'}</p>
            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat__value">{recipes.length}</span>
                <span className="profile-stat__label">Recetas</span>
              </div>
            </div>
          </div>
        </div>

        <h2 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>
          Recetas de {profile.name}
        </h2>

        {recipes.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__icon">🍽️</p>
            <h3 className="empty-state__title">{profile.name} aún no tiene recetas publicadas</h3>
          </div>
        ) : (
          <div className="recipes-grid">
            {recipes.map(recipe => (
              <RecipeCard key={recipe.id} recipe={recipe} onFavoriteChange={loadProfile} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
