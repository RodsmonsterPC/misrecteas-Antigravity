'use client'

import type { Category } from '@/lib/types'

interface CategoryFilterProps {
  categories: Category[]
  selected: number | null
  onSelect: (id: number | null) => void
}

export default function CategoryFilter({ categories, selected, onSelect }: CategoryFilterProps) {
  return (
    <div className="category-filters" role="group" aria-label="Filtrar por categoría">
      <button
        className={`category-filters__btn${selected === null ? ' active' : ''}`}
        onClick={() => onSelect(null)}
        aria-pressed={selected === null}
      >
        Todos
      </button>
      {categories.map(cat => (
        <button
          key={cat.id}
          className={`category-filters__btn${selected === cat.id ? ' active' : ''}`}
          onClick={() => onSelect(cat.id)}
          aria-pressed={selected === cat.id}
        >
          <span>{cat.icon}</span>
          {cat.name}
        </button>
      ))}
    </div>
  )
}
