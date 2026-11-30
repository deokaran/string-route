import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getUsersCollection } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { currentPassword, newPassword } = body;
    let email = body.email;

    if (!email) {
      const cookieStore = await cookies();
      const userCookie = cookieStore.get("stringroute_user");
      if (userCookie?.value) {
        try {
          const parsed = JSON.parse(userCookie.value);
          email = parsed.email;
        } catch {
          // ignore
        }
      }
    }

    if (!email?.trim()) {
      return NextResponse.json(
        { error: "User session not found. Please sign in again." },
        { status: 401 }
      );
    }

    if (!currentPassword?.trim() || !newPassword?.trim()) {
      return NextResponse.json(
        { error: "Current password and new password are required." },
        { status: 400 }
      );
    }

    if (newPassword.trim().length < 4) {
      return NextResponse.json(
        { error: "New password must be at least 4 characters long." },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const cleanEmail = email.toLowerCase().trim();
    const user = await users.findOne({
      $or: [{ email: cleanEmail }, { "data.email": cleanEmail }],
    });

    if (!user) {
      return NextResponse.json(
        { error: "User account not found." },
        { status: 404 }
      );
    }

    const isCurrentValid =
      user.password === currentPassword.trim() || user.data?.password === currentPassword.trim();

    if (!isCurrentValid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    // Update password in MongoDB directly
    await users.updateOne(
      { _id: user._id },
      {
        $set: {
          password: newPassword.trim(),
          ...(user.data ? { "data.password": newPassword.trim() } : {}),
        },
      }
    );

    return NextResponse.json({
      message: "Password updated successfully.",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to change password.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
