'use client'

// Página de editar receta – reutiliza la lógica del formulario
// Simplemente redirige al componente de forma con el id de la receta
import { useParams } from 'next/navigation'
import RecipeFormPage from '@/app/receta/nueva/page'

export default function EditarRecetaPage() {
  // El componente receta/nueva/page.tsx detecta si tiene id en params y actúa como edición
  return <RecipeFormPage />
}
