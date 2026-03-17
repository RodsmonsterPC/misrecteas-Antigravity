export interface Profile {
  id: string
  name: string
  bio: string
  avatar_url: string
  created_at: string
}

export interface Category {
  id: number
  name: string
  slug: string
  icon: string
}

export interface Recipe {
  id: string
  author_id: string
  category_id: number
  title: string
  description: string
  steps: Step[]
  prep_time: number
  servings: number
  difficulty: 'Fácil' | 'Media' | 'Alta'
  image_url: string
  is_published: boolean
  created_at: string
  updated_at: string
  // Joined
  profiles?: Profile
  categories?: Category
  votes?: Vote[]
  favorites?: Favorite[]
  _likes?: number
  _dislikes?: number
  _is_favorite?: boolean
  _user_vote?: boolean | null
}

export interface Step {
  step: number
  title: string
  description: string
}

export interface RecipeIngredient {
  id: number
  recipe_id: string
  name: string
  quantity: string
  sort_order: number
}

export interface Comment {
  id: string
  recipe_id: string
  user_id: string
  parent_id: string | null
  content: string
  created_at: string
  // Joined
  profiles?: Profile
  replies?: Comment[]
}

export interface Vote {
  id: number
  recipe_id: string
  user_id: string
  is_like: boolean
  created_at: string
}

export interface Favorite {
  id: number
  recipe_id: string
  user_id: string
  created_at: string
}
