'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useAuth } from './AuthProvider'
import { createClient } from '@/lib/supabase'
import type { Recipe } from '@/lib/types'

interface RecipeCardProps {
  recipe: Recipe
  // Recibe el id y el nuevo estado para que el padre actualice solo esa tarjeta
  onFavoriteChange?: (recipeId: string, newIsFav: boolean) => void
}

export default function RecipeCard({ recipe, onFavoriteChange }: RecipeCardProps) {
  const { user } = useAuth()
  const supabase = createClient()
  const [isFav, setIsFav] = useState(recipe._is_favorite ?? false)
  const [loading, setLoading] = useState(false)

  async function toggleFavorite(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!user) {
      window.location.href = '/login'
      return
    }
    setLoading(true)
    const newFav = !isFav
    if (isFav) {
      await supabase.from('favorites').delete()
        .eq('recipe_id', recipe.id).eq('user_id', user.id)
    } else {
      await supabase.from('favorites').insert({ recipe_id: recipe.id, user_id: user.id })
    }
    setIsFav(newFav)
    setLoading(false)
    // Notifica al padre con el id y el nuevo estado (sin recargar el grid)
    onFavoriteChange?.(recipe.id, newFav)
  }

  const category = recipe.categories?.name ?? ''
  const likes = recipe._likes ?? 0
  const dislikes = recipe._dislikes ?? 0
  const totalVotes = likes + dislikes
  const rating = totalVotes > 0
    ? ((likes / totalVotes) * 5).toFixed(1)
    : '–'

  return (
    <Link href={`/receta/${recipe.id}`} className="recipe-card" aria-label={`Ver receta: ${recipe.title}`}>
      <div className="recipe-card__image-wrap">
        <img
          src={recipe.image_url || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800'}
          alt={recipe.title}
          loading="lazy"
          onError={e => {
            const img = e.currentTarget
            img.onerror = null
            img.src = 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800'
          }}
        />
        <button
          className={`recipe-card__fav-btn${isFav ? ' active' : ''}`}
          onClick={toggleFavorite}
          disabled={loading}
          aria-label={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
          title={user ? (isFav ? 'Quitar de favoritos' : 'Guardar como favorito') : 'Inicia sesión para guardar'}
        >
          {isFav ? '❤️' : '🤍'}
        </button>
      </div>
      <div className="recipe-card__body">
        {category && <p className="recipe-card__category">{category}</p>}
        <h2 className="recipe-card__title">{recipe.title}</h2>
        <div className="recipe-card__meta">
          <span className="recipe-card__time">
            🕐 {recipe.prep_time} min
          </span>
          <span className="recipe-card__rating">
            <span>⭐</span> {rating}
          </span>
        </div>
      </div>
    </Link>
  )
}
