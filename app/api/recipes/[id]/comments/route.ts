import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import Comment from "@/models/Comment";
import Recipe from "@/models/Recipe";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const commentSchema = z.object({
  text: z
    .string()
    .min(1, "Comment cannot be empty")
    .max(1000, "Comment cannot exceed 1000 characters"),
});

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    await connectDB();

    const comments = await Comment.find({ recipe: id })
      .sort({ createdAt: -1 })
      .populate("user", "_id name image")
      .lean();

    return NextResponse.json(comments);
  } catch (error) {
    console.error("Get comments error:", error);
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
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0].message },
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

    const newComment = await Comment.create({
      user: user._id,
      recipe: id,
      text: parsed.data.text,
    });

    if (recipeExists.createdBy.toString() !== user._id.toString()) {
      const recipeOwner = await User.findById(recipeExists.createdBy).select("notificationsEnabled").lean();
      if (recipeOwner?.notificationsEnabled !== false) {
        const Notification = (await import("@/models/Notification")).default;
        await Notification.create({
          recipient: recipeExists.createdBy,
          actor: user._id,
          type: 'comment',
          recipe: id,
          comment: newComment._id,
        });
      }
    }

    await Recipe.findByIdAndUpdate(id, { $inc: { commentCount: 1 } });

    const populatedComment = await Comment.findById(newComment._id)
      .populate("user", "_id name image")
      .lean();

    return NextResponse.json(populatedComment, { status: 201 });
  } catch (error) {
    console.error("Post comment error:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 },
    );
  }
}
