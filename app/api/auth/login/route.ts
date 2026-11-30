import { NextResponse } from "next/server";
import { getUsersCollection } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = body;

    if (!email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: "Email and password are required." },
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
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const matchedPassword =
      user.password === password.trim() || user.data?.password === password.trim();

    if (!matchedPassword) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const userName = user.name || user.data?.name || cleanEmail.split("@")[0];

    const response = NextResponse.json({
      message: "Signed in successfully.",
      user: {
        id: String(user._id),
        name: userName,
        email: user.email || cleanEmail,
      },
    });

    response.cookies.set(
      "stringroute_user",
      JSON.stringify({
        id: String(user._id),
        name: userName,
        email: user.email || cleanEmail,
      }),
      {
        httpOnly: false,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to sign in.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
