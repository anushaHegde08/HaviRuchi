import mongoose, { Schema, Document } from "mongoose";

export interface IRating extends Document {
  user: mongoose.Types.ObjectId;
  recipe: mongoose.Types.ObjectId;
  value: number;
  createdAt: Date;
  updatedAt: Date;
}

const RatingSchema = new Schema<IRating>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    recipe: { type: Schema.Types.ObjectId, ref: "Recipe", required: true },
    value: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not an integer value",
      },
    },
  },
  { timestamps: true },
);

RatingSchema.index({ recipe: 1, user: 1 }, { unique: true });

if (process.env.NODE_ENV !== "production") {
  delete mongoose.models.Rating;
}

export default mongoose.models.Rating ||
  mongoose.model<IRating>("Rating", RatingSchema);
