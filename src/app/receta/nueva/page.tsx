'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/components/AuthProvider'
import { useToast, ToastContainer } from '@/components/Toast'
import type { Category, RecipeIngredient } from '@/lib/types'

interface IngredientField { name: string; quantity: string }
interface StepField { title: string; description: string }

interface RecipeFormPageProps {
  params?: { id?: string }
}

export default function RecipeFormPage() {
  const router = useRouter()
  const params = useParams()
  const recipeId = params?.id as string | undefined
  const isEdit = Boolean(recipeId && recipeId !== 'nueva')
  const { user, loading: authLoading } = useAuth()
  const supabase = createClient()
  const { toasts, addToast, removeToast } = useToast()

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [prepTime, setPrepTime] = useState('30')
  const [servings, setServings] = useState('4')
  const [difficulty, setDifficulty] = useState('Media')
  const [imageUrl, setImageUrl] = useState('')
  const [isPublished, setIsPublished] = useState(true)
  const [ingredients, setIngredients] = useState<IngredientField[]>([{ name: '', quantity: '' }])
  const [steps, setSteps] = useState<StepField[]>([{ title: '', description: '' }])

  useEffect(() => {
    if (!authLoading && !user) { router.push('/login'); return }
    loadCategories()
    if (isEdit && recipeId) loadRecipe(recipeId)
    else setLoading(false)
  }, [user, authLoading, recipeId])

  async function loadCategories() {
    const { data } = await supabase.from('categories').select('*').order('id')
    if (data) { setCategories(data); if (!categoryId) setCategoryId(String(data[0]?.id ?? '')) }
  }

  async function loadRecipe(id: string) {
    const [rRes, ingRes] = await Promise.all([
      supabase.from('recipes').select('*').eq('id', id).single(),
      supabase.from('recipe_ingredients').select('*').eq('recipe_id', id).order('sort_order'),
    ])
    if (rRes.data) {
      const r = rRes.data
      if (r.author_id !== user?.id) { router.push('/perfil'); return }
      setTitle(r.title)
      setDescription(r.description ?? '')
      setCategoryId(String(r.category_id))
      setPrepTime(String(r.prep_time))
      setServings(String(r.servings))
      setDifficulty(r.difficulty)
      setImageUrl(r.image_url ?? '')
      setIsPublished(r.is_published)
      if (Array.isArray(r.steps) && r.steps.length > 0) {
        setSteps(r.steps.map((s: { title: string; description: string }) => ({ title: s.title, description: s.description })))
      }
    }
    if (ingRes.data && ingRes.data.length > 0) {
      setIngredients(ingRes.data.map((i: RecipeIngredient) => ({ name: i.name, quantity: i.quantity })))
    }
    setLoading(false)
  }

  function addIngredient() { setIngredients(prev => [...prev, { name: '', quantity: '' }]) }
  function removeIngredient(i: number) { setIngredients(prev => prev.filter((_, idx) => idx !== i)) }
  function updateIngredient(i: number, field: keyof IngredientField, val: string) {
    setIngredients(prev => prev.map((ing, idx) => idx === i ? { ...ing, [field]: val } : ing))
  }
  function addStep() { setSteps(prev => [...prev, { title: '', description: '' }]) }
  function removeStep(i: number) { setSteps(prev => prev.filter((_, idx) => idx !== i)) }
  function updateStep(i: number, field: keyof StepField, val: string) {
    setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: val } : s))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user || !title.trim()) { addToast('El título es obligatorio', 'error'); return }
    setSaving(true)

    const recipeData = {
      author_id: user.id,
      category_id: Number(categoryId),
      title: title.trim(),
      description: description.trim(),
      steps: steps.map((s, i) => ({ step: i + 1, title: s.title, description: s.description })),
      prep_time: Number(prepTime),
      servings: Number(servings),
      difficulty,
      image_url: imageUrl,
      is_published: isPublished,
    }

    let rid = recipeId
    if (isEdit && rid) {
      await supabase.from('recipes').update(recipeData).eq('id', rid)
      await supabase.from('recipe_ingredients').delete().eq('recipe_id', rid)
    } else {
      const { data } = await supabase.from('recipes').insert(recipeData).select('id').single()
      rid = data?.id
    }

    if (rid) {
      const ings = ingredients
        .filter(i => i.name.trim())
        .map((i, idx) => ({ recipe_id: rid, name: i.name.trim(), quantity: i.quantity.trim(), sort_order: idx + 1 }))
      if (ings.length > 0) await supabase.from('recipe_ingredients').insert(ings)
    }

    setSaving(false)
    addToast(isEdit ? 'Receta actualizada correctamente' : '¡Receta publicada!', 'success')
    setTimeout(() => router.push(rid ? `/receta/${rid}` : '/perfil'), 600)
  }

  if (authLoading || loading) return <div className="page-wrapper"><div className="spinner-center"><span className="spinner"></span></div></div>

  return (
    <div className="page-wrapper">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="container">
        <div className="recipe-form-page">
          <div className="recipe-form-page__header">
            <h1 className="recipe-form-page__title">
              {isEdit ? '✏️ Editar Receta' : '➕ Crear Nueva Receta'}
            </h1>
            <p className="recipe-form-page__sub">Comparte tu receta con la comunidad de MisRecetas.</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {/* Información básica */}
            <div className="form-card">
              <h2 className="form-card__section-title"><span className="icon">📋</span> Información Básica</h2>
              <div className="form-group">
                <label className="form-label" htmlFor="recipe-title">Título de la Receta *</label>
                <input id="recipe-title" type="text" className="form-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej: Paella de mariscos al estilo valenciano" required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="recipe-desc">Descripción</label>
                <textarea id="recipe-desc" className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe brevemente tu receta..." />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="recipe-category">Categoría</label>
                  <select id="recipe-category" className="form-select" value={categoryId} onChange={e => setCategoryId(e.target.value)}>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="recipe-difficulty">Dificultad</label>
                  <select id="recipe-difficulty" className="form-select" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                    <option value="Fácil">🟢 Fácil</option>
                    <option value="Media">🟡 Media</option>
                    <option value="Alta">🔴 Alta</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="recipe-time">Tiempo Preparación (min)</label>
                  <input id="recipe-time" type="number" className="form-input" value={prepTime} onChange={e => setPrepTime(e.target.value)} min="1" />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="recipe-servings">Número de Personas</label>
                  <input id="recipe-servings" type="number" className="form-input" value={servings} onChange={e => setServings(e.target.value)} min="1" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="recipe-image">URL de la Imagen</label>
                <input id="recipe-image" type="url" className="form-input" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://ejemplo.com/imagen.jpg" />
                {imageUrl && (
                  <div style={{ marginTop: '1.2rem', borderRadius: 'var(--radius-md)', overflow: 'hidden', maxHeight: '20rem' }}>
                    <img src={imageUrl} alt="Vista previa" style={{ width: '100%', height: '20rem', objectFit: 'cover' }} />
                  </div>
                )}
              </div>
              <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
                <input id="recipe-published" type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} style={{ width: '1.8rem', height: '1.8rem', accentColor: 'var(--color-primary)' }} />
                <label htmlFor="recipe-published" style={{ fontSize: '1.5rem', cursor: 'pointer' }}>Publicar receta (visible para todos)</label>
              </div>
            </div>

            {/* Ingredientes */}
            <div className="form-card">
              <h2 className="form-card__section-title"><span className="icon">🧺</span> Ingredientes</h2>
              <div className="dynamic-list">
                {ingredients.map((ing, i) => (
                  <div key={i} className="dynamic-list__item">
                    <input
                      type="text"
                      placeholder="Ingrediente (ej: Harina)"
                      value={ing.name}
                      onChange={e => updateIngredient(i, 'name', e.target.value)}
                      aria-label={`Nombre ingrediente ${i + 1}`}
                    />
                    <input
                      type="text"
                      placeholder="Cantidad (ej: 250g)"
                      value={ing.quantity}
                      onChange={e => updateIngredient(i, 'quantity', e.target.value)}
                      style={{ maxWidth: '16rem' }}
                      aria-label={`Cantidad ingrediente ${i + 1}`}
                    />
                    {ingredients.length > 1 && (
                      <button type="button" className="delete-item-btn" onClick={() => removeIngredient(i)} aria-label="Eliminar ingrediente">✕</button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" className="add-item-btn" onClick={addIngredient} aria-label="Añadir ingrediente">
                ➕ Añadir ingrediente
              </button>
            </div>

            {/* Pasos */}
            <div className="form-card">
              <h2 className="form-card__section-title"><span className="icon">🥄</span> Pasos de Preparación</h2>
              <div className="dynamic-list">
                {steps.map((step, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '3.2rem 1fr auto', gap: '1.2rem', alignItems: 'flex-start', padding: '1.2rem', background: 'var(--color-bg)', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--color-border)' }}>
                    <div className="step-number-badge">{i + 1}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                      <input
                        type="text"
                        placeholder="Título del paso (ej: Batir los huevos)"
                        value={step.title}
                        onChange={e => updateStep(i, 'title', e.target.value)}
                        style={{ width: '100%', padding: '1rem 1.4rem', border: '1.5px solid var(--color-border)', borderRadius: 'var(--radius-sm)', fontSize: '1.4rem' }}
                        aria-label={`Título del paso ${i + 1}`}
                      />
                      <textarea
                        placeholder="Describe los detalles de este paso..."
                        value={step.description}
                        onChange={e => updateStep(i, 'description', e.target.value)}
                        className="dynamic-list__step"
                        aria-label={`Descripción del paso ${i + 1}`}
                      />
                    </div>
                    {steps.length > 1 && (
                      <button type="button" className="delete-item-btn" onClick={() => removeStep(i)} style={{ marginTop: '0.4rem' }} aria-label="Eliminar paso">✕</button>
                    )}
                  </div>
                ))}
              </div>
              <button type="button" className="add-item-btn" onClick={addStep} aria-label="Añadir paso">
                ➕ Añadir paso
              </button>
            </div>

            <div className="form-actions">
              <Link href="/perfil" className="btn btn-outline btn-lg">Cancelar</Link>
              <button type="submit" className="btn btn-primary btn-lg" disabled={saving} aria-busy={saving}>
                {saving ? <span className="spinner" style={{ width: '1.8rem', height: '1.8rem' }}></span> : ''}
                {isEdit ? '💾 Guardar cambios' : '🚀 Publicar Receta'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
