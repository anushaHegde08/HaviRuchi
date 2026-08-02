import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import Rating from "@/models/Rating";
import Recipe from "@/models/Recipe";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const ratingSchema = z.object({
  value: z.number().int().min(1).max(5),
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await connectDB();

    const recipe = await Recipe.findById(id)
      .select("ratingAverage ratingCount")
      .lean();
    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    }

    let userRating = null;
    const session = await getServerSession(authOptions);
    if (session?.user?.email) {
      const User = (await import("@/models/User")).default;
      const user = await User.findOne({ email: session.user.email })
        .select("_id")
        .lean();
      if (user) {
        const rating = await Rating.findOne({ recipe: id, user: user._id }).lean();
        if (rating) {
          userRating = rating.value;
        }
      }
    }

    return NextResponse.json({
      ratingAverage: recipe.ratingAverage || 0,
      ratingCount: recipe.ratingCount || 0,
      userRating,
    });
  } catch (error) {
    console.error("Get ratings error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ratingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid rating value" },
        { status: 400 },
      );
    }

    await connectDB();

    const User = (await import("@/models/User")).default;
    const user = await User.findOne({ email: session.user.email })
      .select("_id")
      .lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const recipeExists = await Recipe.findById(id).lean();
    if (!recipeExists) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    }

    const existingRating = await Rating.findOne({ recipe: id, user: user._id }).lean();

    // Upsert rating
    await Rating.findOneAndUpdate(
      { recipe: id, user: user._id },
      { value: parsed.data.value },
      { upsert: true, returnDocument: 'after' },
    );

    if (!existingRating && recipeExists.createdBy.toString() !== user._id.toString()) {
      const recipeOwner = await User.findById(recipeExists.createdBy).select("notificationsEnabled").lean();
      if (recipeOwner?.notificationsEnabled !== false) {
        const Notification = (await import("@/models/Notification")).default;
        await Notification.create({
          recipient: recipeExists.createdBy,
          actor: user._id,
          type: 'rating',
          recipe: id,
        });
      }
    }

    // Aggregate to update Recipe
    const stats = await Rating.aggregate([
      { $match: { recipe: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: "$recipe",
          ratingCount: { $sum: 1 },
          ratingAverage: { $avg: "$value" },
        },
      },
    ]);

    let newAverage = 0;
    let newCount = 0;

    if (stats.length > 0) {
      newCount = stats.length > 0 ? stats[0].ratingCount : 0;
      const rawAvg = stats.length > 0 ? stats[0].ratingAverage : 0;
      newAverage = Math.round(rawAvg * 10) / 10;
    }

    await Recipe.findByIdAndUpdate(id, {
      ratingAverage: newAverage,
      ratingCount: newCount,
    });

    return NextResponse.json({
      message: "Rating saved successfully",
      ratingAverage: newAverage,
      ratingCount: newCount,
      userRating: parsed.data.value,
    });
  } catch (error) {
    console.error("Post rating error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
