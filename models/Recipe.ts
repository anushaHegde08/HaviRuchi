import mongoose, { Schema, Document } from "mongoose";
import Notification from "./Notification";

export interface IRecipe extends Document {
  title: string;
  description: string;
  image?: string;
  category: string;
  subCategory?: string | null;
  difficulty: "Easy" | "Medium" | "Hard";
  timeNeeded: number;
  servings: number;
  ingredients: {
    name: string;
    quantity: number | null;
    unit: string;
  }[];
  instructions: string[];
  isFavorite: boolean;
  status: "pending" | "approved" | "rejected";
  reviewNote?: string | null;
  ratingAverage: number;
  ratingCount: number;
  favoritesCount: number;
  commentCount: number;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const RecipeSchema = new Schema<IRecipe>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    image: { type: String },
    category: { type: String, required: true },
    subCategory: { type: String, default: null },
    difficulty: {
      type: String,
      enum: ["Easy", "Medium", "Hard"],
      required: true,
    },
    timeNeeded: { type: Number, required: true },
    servings: { type: Number, required: true },
    ingredients: [
      {
        name: { type: String, required: true },
        quantity: { type: Number, default: null },
        unit: { type: String, required: true },
      },
    ],
    instructions: [{ type: String, required: true }],
    isFavorite: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewNote: { type: String, default: null },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    favoritesCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

if (process.env.NODE_ENV !== "production") {
  delete mongoose.models.Recipe;
}

RecipeSchema.pre("findOneAndDelete", async function () {
  const recipeId = this.getQuery()["_id"];
  if (recipeId) {
    await Notification.deleteMany({ recipe: recipeId });
  }
});

export default mongoose.models.Recipe ||
  mongoose.model<IRecipe>("Recipe", RecipeSchema);
