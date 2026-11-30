import { NextResponse } from "next/server";
import { getRoutesCollection } from "@/lib/db";

export async function GET() {
  try {
    const routesCollection = await getRoutesCollection();
    const routes = await routesCollection
      .find({}, { projection: { name: 1, path: 1, method: 1, statusCode: 1 } })
      .toArray();

    return NextResponse.json(
      {
        service: "StringRoute",
        status: "active",
        routes_count: routes.length,
        routes: routes.map((r) => ({
          name: r.name,
          path: r.path,
          method: r.method,
          endpoint: `/r${r.path}`,
          statusCode: r.statusCode || 200,
        })),
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "*",
    },
  });
}
