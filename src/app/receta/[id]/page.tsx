'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/components/AuthProvider'
import { useToast, ToastContainer } from '@/components/Toast'
import type { Recipe, RecipeIngredient, Comment } from '@/lib/types'

export default function RecetaPage() {
  const { id } = useParams() as { id: string }
  const router = useRouter()
  const { user, profile } = useAuth()
  const supabase = createClient()
  const { toasts, addToast, removeToast } = useToast()

  const [recipe, setRecipe] = useState<Recipe | null>(null)
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [isFav, setIsFav] = useState(false)
  const [userVote, setUserVote] = useState<boolean | null>(null)
  const [likes, setLikes] = useState(0)
  const [dislikes, setDislikes] = useState(0)
  const [loading, setLoading] = useState(true)
  const [newComment, setNewComment] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [replyTo, setReplyTo] = useState<Comment | null>(null)
  const [replyText, setReplyText] = useState('')

  useEffect(() => { loadAll() }, [id, user])

  async function loadAll() {
    setLoading(true)
    const [recipeRes, ingRes, commentRes] = await Promise.all([
      supabase.from('recipes').select('*, profiles(*), categories(*), votes(*), favorites(*)').eq('id', id).single(),
      supabase.from('recipe_ingredients').select('*').eq('recipe_id', id).order('sort_order'),
      supabase.from('comments').select('*, profiles(*)').eq('recipe_id', id).is('parent_id', null).order('created_at'),
    ])
    if (recipeRes.data) {
      const r = recipeRes.data
      const ls = r.votes?.filter((v: { is_like: boolean }) => v.is_like).length ?? 0
      const ds = r.votes?.filter((v: { is_like: boolean }) => !v.is_like).length ?? 0
      setLikes(ls); setDislikes(ds)
      setIsFav(user ? r.favorites?.some((f: { user_id: string }) => f.user_id === user.id) : false)
      setUserVote(user ? (r.votes?.find((v: { user_id: string; is_like: boolean }) => v.user_id === user.id)?.is_like ?? null) : null)
      setRecipe(r)
    }
    if (ingRes.data) setIngredients(ingRes.data)
    if (commentRes.data) {
      // Cargar respuestas
      const rootComments = commentRes.data
      const { data: replies } = await supabase.from('comments').select('*, profiles(*)').in('parent_id', rootComments.map((c: Comment) => c.id))
      const commentsWithReplies = rootComments.map((c: Comment) => ({
        ...c,
        replies: replies?.filter((r: Comment) => r.parent_id === c.id) ?? []
      }))
      setComments(commentsWithReplies)
    }
    setLoading(false)
  }

  async function toggleFavorite() {
    if (!user) { router.push('/login'); return }
    if (isFav) {
      await supabase.from('favorites').delete().eq('recipe_id', id).eq('user_id', user.id)
      setIsFav(false)
      addToast('Eliminado de favoritos', 'info')
    } else {
      await supabase.from('favorites').insert({ recipe_id: id, user_id: user.id })
      setIsFav(true)
      addToast('¡Guardado en favoritos! ❤️', 'success')
    }
  }

  async function vote(isLike: boolean) {
    if (!user) { router.push('/login'); return }
    if (userVote === isLike) {
      // Quitar voto
      await supabase.from('votes').delete().eq('recipe_id', id).eq('user_id', user.id)
      setUserVote(null)
      if (isLike) setLikes(l => l - 1); else setDislikes(d => d - 1)
    } else if (userVote === null) {
      // Votar
      await supabase.from('votes').insert({ recipe_id: id, user_id: user.id, is_like: isLike })
      setUserVote(isLike)
      if (isLike) setLikes(l => l + 1); else setDislikes(d => d + 1)
    } else {
      // Cambiar voto
      await supabase.from('votes').update({ is_like: isLike }).eq('recipe_id', id).eq('user_id', user.id)
      if (isLike) { setLikes(l => l + 1); setDislikes(d => d - 1) }
      else { setDislikes(d => d + 1); setLikes(l => l - 1) }
      setUserVote(isLike)
    }
    addToast(isLike ? '¡Voto positivo registrado!' : 'Voto negativo registrado', 'success')
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault()
    if (!user || !newComment.trim()) return
    setSubmittingComment(true)
    await supabase.from('comments').insert({ recipe_id: id, user_id: user.id, content: newComment.trim() })
    setNewComment('')
    setSubmittingComment(false)
    addToast('Comentario publicado', 'success')
    loadAll()
  }

  async function submitReply(e: React.FormEvent, parentComment: Comment) {
    e.preventDefault()
    if (!user || !replyText.trim()) return
    // Solo el autor de la receta puede responder
    if (recipe?.author_id !== user.id) { addToast('Solo el autor puede responder comentarios', 'error'); return }
    await supabase.from('comments').insert({ recipe_id: id, user_id: user.id, content: replyText.trim(), parent_id: parentComment.id })
    setReplyTo(null); setReplyText('')
    addToast('Respuesta publicada', 'success')
    loadAll()
  }

  if (loading) return <div className="page-wrapper"><div className="spinner-center"><span className="spinner" aria-label="Cargando receta"></span></div></div>
  if (!recipe) return <div className="page-wrapper"><div className="container"><div className="empty-state"><p className="empty-state__icon">😕</p><h1 className="empty-state__title">Receta no encontrada</h1><Link href="/" className="btn btn-primary" style={{ marginTop: '1.6rem' }}>Volver al inicio</Link></div></div></div>

  const isAuthor = user?.id === recipe.author_id
  const authorInitial = recipe.profiles?.name?.charAt(0).toUpperCase() ?? 'U'
  const steps = Array.isArray(recipe.steps) ? recipe.steps : []

  return (
    <div className="page-wrapper">
      <ToastContainer toasts={toasts} onClose={removeToast} />
      <div className="container">
        {/* Hero imagen */}
        <div className="recipe-hero">
          <img
            src={recipe.image_url || 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=1200'}
            alt={recipe.title}
          />
          <div className="recipe-hero__overlay">
            <h1 className="recipe-hero__title">{recipe.title}</h1>
            <div className="recipe-hero__meta">
              <span>🕐 {recipe.prep_time} min</span>
              <span>👥 {recipe.servings} personas</span>
              <span>📊 {recipe.difficulty}</span>
            </div>
          </div>
          <div className="recipe-hero__actions">
            <button
              className={`recipe-hero__action-btn fav`}
              onClick={toggleFavorite}
              aria-label={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              title={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            >
              {isFav ? '❤️' : '🤍'}
            </button>
          </div>
        </div>

        {/* Autor + votos */}
        <div className="recipe-author-bar">
          <div className="recipe-author-bar__left">
            <Link href={`/perfil/${recipe.author_id}`}>
              {recipe.profiles?.avatar_url ? (
                <img src={recipe.profiles.avatar_url} alt={recipe.profiles.name} className="recipe-author-bar__avatar" />
              ) : (
                <div className="recipe-author-bar__avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-primary)', color: 'white', fontWeight: 700, fontSize: '2rem' }}>
                  {authorInitial}
                </div>
              )}
            </Link>
            <div>
              <p className="recipe-author-bar__name">{recipe.profiles?.name ?? 'Chef'}</p>
              {recipe.profiles?.bio && <p className="recipe-author-bar__bio">{recipe.profiles.bio}</p>}
              <Link href={`/perfil/${recipe.author_id}`} className="recipe-author-bar__link">Ver perfil completo</Link>
            </div>
          </div>
          <div className="recipe-author-bar__votes">
            <button
              className={`vote-btn like${userVote === true ? ' active' : ''}`}
              onClick={() => vote(true)}
              aria-label={`Me gusta (${likes})`}
              aria-pressed={userVote === true}
            >
              👍 {likes}
            </button>
            <button
              className={`vote-btn dislike${userVote === false ? ' active' : ''}`}
              onClick={() => vote(false)}
              aria-label={`No me gusta (${dislikes})`}
              aria-pressed={userVote === false}
            >
              👎 {dislikes}
            </button>
            {isAuthor && (
              <Link href={`/receta/${id}/editar`} className="btn btn-primary btn-sm">✏️ Editar</Link>
            )}
          </div>
        </div>

        {/* Contenido principal: ingredientes + pasos */}
        <div className="recipe-detail-grid">
          {/* Ingredientes */}
          <div className="recipe-section">
            <h2 className="recipe-section__title"><span className="icon">🧺</span> Ingredientes</h2>
            <ul className="ingredients-list">
              {ingredients.map(ing => (
                <li key={ing.id}>
                  <input type="checkbox" id={`ing-${ing.id}`} aria-label={ing.name} />
                  <label htmlFor={`ing-${ing.id}`}>
                    <strong>{ing.quantity}</strong>{ing.quantity ? ' de ' : ''}{ing.name}
                  </label>
                </li>
              ))}
              {ingredients.length === 0 && <li style={{ color: 'var(--color-text-muted)' }}>Sin ingredientes registrados</li>}
            </ul>
            <div className="ingredients-servings">¡Rinde para {recipe.servings} personas!</div>
          </div>

          {/* Pasos */}
          <div className="recipe-section">
            <h2 className="recipe-section__title"><span className="icon">🥄</span> Pasos de Preparación</h2>
            {recipe.description && <p style={{ fontSize: '1.5rem', color: 'var(--color-text-secondary)', marginBottom: '2rem', lineHeight: 1.6 }}>{recipe.description}</p>}
            <ol className="steps-list" aria-label="Pasos de la receta">
              {steps.map((step, i) => (
                <li key={i} className="step-item">
                  <div className="step-number" aria-hidden="true">{step.step ?? i + 1}</div>
                  <div>
                    <p className="step-item__title">{step.title}</p>
                    <p className="step-item__desc">{step.description}</p>
                  </div>
                </li>
              ))}
              {steps.length === 0 && <p style={{ color: 'var(--color-text-muted)' }}>Sin pasos registrados</p>}
            </ol>
          </div>
        </div>

        {/* Comentarios */}
        <section className="comments-section" aria-label="Comentarios">
          <h2 className="recipe-section__title" style={{ marginBottom: '2rem' }}>
            <span className="icon">💬</span> Comentarios ({comments.length})
          </h2>

          {comments.length === 0 ? (
            <p style={{ color: 'var(--color-text-muted)', fontSize: '1.4rem', paddingBottom: '1.6rem' }}>Sé el primero en comentar esta receta.</p>
          ) : (
            comments.map(comment => {
              const cInitial = comment.profiles?.name?.charAt(0).toUpperCase() ?? 'U'
              return (
                <div key={comment.id}>
                  <div className="comment-item">
                    <div className="comment-avatar">
                      {comment.profiles?.avatar_url ? (
                        <img src={comment.profiles.avatar_url} alt={comment.profiles.name} />
                      ) : (
                        <div className="comment-avatar-placeholder">{cInitial}</div>
                      )}
                    </div>
                    <div>
                      <div className="comment-header">
                        <strong className="comment-author">{comment.profiles?.name ?? 'Usuario'}</strong>
                        {comment.user_id === recipe.author_id && (
                          <span className="comment-badge">AUTOR</span>
                        )}
                        <span className="comment-date">
                          {new Date(comment.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      <p className="comment-content">{comment.content}</p>
                      {isAuthor && replyTo?.id !== comment.id && (
                        <button className="btn btn-ghost btn-sm" style={{ marginTop: '0.6rem' }} onClick={() => setReplyTo(comment)}>
                          ↩️ Responder
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Respuestas */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="comment-replies">
                      {comment.replies.map((reply: Comment) => (
                        <div key={reply.id} className="comment-item">
                          <div className="comment-avatar">
                            {reply.profiles?.avatar_url ? (
                              <img src={reply.profiles.avatar_url} alt={reply.profiles.name} />
                            ) : (
                              <div className="comment-avatar-placeholder">{reply.profiles?.name?.charAt(0).toUpperCase() ?? 'U'}</div>
                            )}
                          </div>
                          <div>
                            <div className="comment-header">
                              <strong className="comment-author">{reply.profiles?.name}</strong>
                              {reply.user_id === recipe.author_id && <span className="comment-badge">AUTOR</span>}
                              <span className="comment-date">{new Date(reply.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
                            </div>
                            <p className="comment-content">{reply.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Formulario respuesta del autor */}
                  {isAuthor && replyTo?.id === comment.id && (
                    <div className="comment-replies">
                      <form onSubmit={e => submitReply(e, comment)} className="comment-add-form">
                        <div className="comment-avatar-placeholder" style={{ width: '4rem', height: '4rem', fontSize: '1.4rem' }}>
                          {profile?.name?.charAt(0).toUpperCase() ?? 'A'}
                        </div>
                        <div>
                          <textarea
                            className="comment-add-form"
                            style={{ width: '100%', padding: '1.2rem', border: '1.5px solid var(--color-border)', borderRadius: '0.8rem', fontSize: '1.4rem', minHeight: '7rem', resize: 'vertical' }}
                            placeholder="Escribe tu respuesta..."
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            required
                            aria-label="Responder al comentario"
                          />
                          <div className="comment-add-form__actions" style={{ display: 'flex', gap: '0.8rem', marginTop: '0.8rem' }}>
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setReplyTo(null)}>Cancelar</button>
                            <button type="submit" className="btn btn-primary btn-sm">Responder</button>
                          </div>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              )
            })
          )}

          {/* Añadir comentario */}
          {user ? (
            <form onSubmit={submitComment} className="comment-add-form">
              <div className="comment-avatar">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt={profile.name} />
                ) : (
                  <div className="comment-avatar-placeholder">{profile?.name?.charAt(0).toUpperCase() ?? 'U'}</div>
                )}
              </div>
              <div>
                <textarea
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  placeholder="Añade tu comentario..."
                  required
                  aria-label="Escribe un comentario"
                />
                <div className="comment-add-form__actions">
                  <button type="submit" className="btn btn-primary" disabled={submittingComment || !newComment.trim()}>
                    Publicar
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '1.4rem', paddingTop: '1.6rem', borderTop: '1px solid var(--color-border)' }}>
              <Link href="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>Inicia sesión</Link> para comentar.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
