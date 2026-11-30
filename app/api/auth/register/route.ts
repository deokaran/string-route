import { NextResponse } from "next/server";
import { getUsersCollection } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, password } = body;

    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters long." },
        { status: 400 }
      );
    }

    const users = await getUsersCollection();
    const cleanEmail = email.toLowerCase().trim();
    const existingUser = await users.findOne({
      $or: [{ email: cleanEmail }, { "data.email": cleanEmail }],
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 400 }
      );
    }

    const newUserData = {
      name: name.trim(),
      email: cleanEmail,
      password: password.trim(),
      createdAt: new Date(),
    };

    const result = await users.insertOne(newUserData);

    const response = NextResponse.json({
      message: "Account created successfully.",
      user: {
        id: String(result.insertedId),
        name: newUserData.name,
        email: newUserData.email,
      },
    });

    response.cookies.set(
      "stringroute_user",
      JSON.stringify({
        id: String(result.insertedId),
        name: newUserData.name,
        email: newUserData.email,
      }),
      {
        httpOnly: false,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    return response;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to register.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
