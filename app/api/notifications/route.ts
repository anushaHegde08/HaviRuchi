import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import Notification from "@/models/Notification";
import User from "@/models/User";
import Recipe from "@/models/Recipe";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const user = await User.findOne({ email: session.user.email }).select("_id").lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Force models to load in case they aren't registered yet
    await Recipe.findOne().select("_id").lean().limit(1);

    const notifications = await Notification.find({
      recipient: user._id,
      dismissed: false,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("actor", "name")
      .populate("recipe", "title")
      .lean();

    const unreadCount = await Notification.countDocuments({
      recipient: user._id,
      read: false,
      dismissed: false,
    });

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error("Get notifications error:", error);
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
