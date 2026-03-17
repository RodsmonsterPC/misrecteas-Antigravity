'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/components/AuthProvider'
import { createClient } from '@/lib/supabase'
import RecipeCard from '@/components/RecipeCard'
import type { Recipe } from '@/lib/types'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function FavoritosPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return }
    if (user) loadFavorites()
  }, [user, authLoading])

  async function loadFavorites() {
    setLoading(true)
    const { data } = await supabase
      .from('favorites')
      .select('recipe_id, recipes(*, profiles(*), categories(*), votes(*), favorites(*))')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false })

    if (data) {
      const recipes = data.map(f => {
        const r = f.recipes as unknown as Recipe & { votes: { is_like: boolean; user_id: string }[]; favorites: { user_id: string }[] }
        return {
          ...r,
          _likes: r.votes?.filter(v => v.is_like).length ?? 0,
          _dislikes: r.votes?.filter(v => !v.is_like).length ?? 0,
          _is_favorite: true,
        }
      }).filter(Boolean)
      setRecipes(recipes as Recipe[])
    }
    setLoading(false)
  }

  if (authLoading || loading) return <div className="page-wrapper"><div className="spinner-center"><span className="spinner" aria-label="Cargando favoritos"></span></div></div>

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 style={{ fontSize: '2.8rem', fontWeight: 800, marginBottom: '2.4rem' }}>
          ❤️ Mis Recetas Favoritas
        </h1>
        {recipes.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__icon">💔</p>
            <h2 className="empty-state__title">Aún no tienes favoritas</h2>
            <p className="empty-state__text">Explora recetas y guarda las que más te gusten haciendo clic en el corazón ❤️</p>
            <Link href="/" className="btn btn-primary" style={{ marginTop: '2rem' }}>Explorar recetas</Link>
          </div>
        ) : (
          <section className="recipes-grid" aria-label="Mis recetas favoritas">
            {recipes.map(recipe => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onFavoriteChange={loadFavorites}
              />
            ))}
          </section>
        )}
      </div>
    </div>
  )
}
