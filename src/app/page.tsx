'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import RecipeCard from '@/components/RecipeCard'
import Pagination from '@/components/Pagination'
import CategoryFilter from '@/components/CategoryFilter'
import type { Recipe, Category } from '@/lib/types'
import { useAuth } from '@/components/AuthProvider'

const PAGE_SIZE = 8

function HomeContent() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  // Inicializar search desde la URL (?q=) para que el buscador del header funcione
  const [search, setSearch] = useState(() => searchParams.get('q') ?? '')
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  // Sincronizar el término de búsqueda si cambia en la URL (ej: desde el header)
  useEffect(() => {
    const q = searchParams.get('q') ?? ''
    setSearch(q)
  }, [searchParams])

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    setPage(1)
    loadRecipes(1, search, selectedCategory)
  }, [search, selectedCategory, user])

  async function loadCategories() {
    const { data } = await supabase.from('categories').select('*').order('id')
    if (data) setCategories(data)
  }

  async function loadRecipes(p: number, currentSearch = search, currentCategory = selectedCategory) {
    setLoading(true)
    const from = (p - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('recipes')
      .select(`
        *,
        profiles (id, name, avatar_url),
        categories (id, name, slug, icon),
        votes (id, user_id, is_like),
        favorites (id, user_id)
      `, { count: 'exact' })
      .eq('is_published', true)

    if (currentSearch.trim()) {
      query = query.ilike('title', `%${currentSearch.trim()}%`)
    }
    if (currentCategory) {
      query = query.eq('category_id', currentCategory)
    }

    query = query.order('created_at', { ascending: false }).range(from, to)

    const { data, count } = await query

    if (data) {
      const enriched = data.map(r => ({
        ...r,
        _likes: r.votes?.filter((v: { is_like: boolean }) => v.is_like).length ?? 0,
        _dislikes: r.votes?.filter((v: { is_like: boolean }) => !v.is_like).length ?? 0,
        _is_favorite: user ? r.favorites?.some((f: { user_id: string }) => f.user_id === user.id) : false,
      }))
      setRecipes(enriched)
    }
    setTotal(count ?? 0)
    setLoading(false)
  }

  /**
   * Actualiza el estado de favorito de una receta específica en local
   * sin recargar todos los resultados. Esto evita el parpadeo/reload del grid.
   */
  function handleFavoriteChange(recipeId: string, newIsFav: boolean) {
    setRecipes(prev =>
      prev.map(r => r.id === recipeId ? { ...r, _is_favorite: newIsFav } : r)
    )
  }

  function handlePageChange(p: number) {
    setPage(p)
    loadRecipes(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="page-wrapper">
      <div className="container">
        {/* Buscador hero */}
        <section className="search-hero" aria-label="Buscador principal">
          <form className="search-hero__input-wrap" onSubmit={handleSearch} role="search">
            <span className="search-icon" aria-hidden="true">🔍</span>
            <input
              id="hero-search"
              type="search"
              placeholder="¿Qué te apetece cocinar hoy?"
              value={search}
              onChange={e => setSearch(e.target.value)}
              aria-label="Buscar receta"
            />
          </form>
        </section>

        {/* Filtros de categoría */}
        <CategoryFilter
          categories={categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />

        {/* Grid de recetas */}
        {loading ? (
          <div className="spinner-center"><span className="spinner" aria-label="Cargando recetas"></span></div>
        ) : recipes.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state__icon">🍽️</p>
            <h2 className="empty-state__title">No encontramos recetas</h2>
            <p className="empty-state__text">Prueba con otro término de búsqueda o cambia la categoría.</p>
          </div>
        ) : (
          <section className="recipes-grid" aria-label="Listado de recetas">
            {recipes.map(recipe => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onFavoriteChange={handleFavoriteChange}
              />
            ))}
          </section>
        )}

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="page-wrapper"><div className="spinner-center"><span className="spinner"></span></div></div>}>
      <HomeContent />
    </Suspense>
  )
}
