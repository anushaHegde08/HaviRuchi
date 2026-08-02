export interface RecipeItem {
  id: string;
  _id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  subCategory?: string;
  timeNeeded: number;
  difficulty: string;
  servings: number;
  isFavorite: boolean;
  status?: "pending" | "approved" | "rejected";
  reviewNote?: string;
  ratingAverage?: number;
  ratingCount?: number;
  favoritesCount?: number;
  commentCount?: number;
  createdBy?: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt?: string | Date;
}

export interface AddField {
  id: number;
  value: string;
  measurement?: string;
}

export interface Ingredient {
  name: string;
  quantity: number | null;
  unit: string;
}

export interface RecipeDetail extends RecipeItem {
  ingredients: Ingredient[];
  instructions: string[];
}

export interface CommentUser {
  _id: string;
  name: string;
  image?: string;
}

export interface RecipeComment {
  _id: string;
  user: CommentUser;
  recipe: string;
  text: string;
  parentComment: string | null;
  createdAt: string;
  updatedAt: string;
}

