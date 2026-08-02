import mongoose, { Schema, Document } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  image?: string;
  phone?: string;
  provider: "credentials" | "google";
  role: "user" | "admin";
  favorites: mongoose.Types.ObjectId[];
  notificationsEnabled: boolean;
  createdAt: Date;
  isVerified: boolean;
  emailVerifyToken: string;
  emailVerifyTokenExpiry: Date;
  resetToken: string;
  resetTokenExpiry: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String },
    image: { type: String },
    phone: { type: String },
    provider: {
      type: String,
      enum: ["credentials", "google"],
      default: "credentials",
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    favorites: [
      {
        type: Schema.Types.ObjectId,
        ref: "Recipe",
      },
    ],
    notificationsEnabled: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    emailVerifyToken: { type: String },
    emailVerifyTokenExpiry: { type: Date },
    resetToken: { type: String },
    resetTokenExpiry: { type: Date },
  },
  { timestamps: true },
);

UserSchema.pre("findOneAndDelete", async function (next) {
  const userId = this.getQuery()["_id"];
  if (userId) {
    const Notification = mongoose.models.Notification || mongoose.model("Notification");
    // Delete notifications where this user is the actor OR the recipient
    await Notification.deleteMany({
      $or: [{ actor: userId }, { recipient: userId }]
    });
  }
  next();
});

export default mongoose.models.User ||
  mongoose.model<IUser>("User", UserSchema);
