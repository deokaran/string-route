import { NextResponse } from "next/server";
import { getRoutesCollection } from "@/lib/db";
import { normalizePath } from "@/lib/pathUtils";

async function handleRequest(
  req: Request,
  props: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await props.params;
  const requestedPath = normalizePath("/" + slug.join("/"));
  const method = req.method.toUpperCase();

  try {
    const routesCollection = await getRoutesCollection();

    // Look for exact match or ALL method match
    let matchedRoute = await routesCollection.findOne({
      path: requestedPath,
      method: { $in: [method, "ALL"] },
    });

    if (!matchedRoute) {
      // Case-insensitive match fallback
      matchedRoute = await routesCollection.findOne({
        path: {
          $regex: `^${requestedPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i",
        },
        method: { $in: [method, "ALL"] },
      });
    }

    if (matchedRoute) {
      const headers = new Headers();
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
      headers.set("Access-Control-Allow-Headers", "*");
      headers.set("Content-Type", "application/json; charset=utf-8");
      headers.set("X-StringRoute-Path", matchedRoute.path);
      headers.set("X-StringRoute-Status", String(matchedRoute.statusCode || 200));

      return new NextResponse(JSON.stringify(matchedRoute.responseJson, null, 2), {
        status: matchedRoute.statusCode || 200,
        headers,
      });
    }

    const availableRoutes = await routesCollection
      .find({}, { projection: { name: 1, path: 1, method: 1, statusCode: 1 } })
      .toArray();

    return NextResponse.json(
      {
        error: "Route not found",
        message: `No mock route configured for [${method}] ${requestedPath}`,
        requested: {
          path: requestedPath,
          method,
        },
        available_routes: availableRoutes.map((r) => ({
          name: r.name,
          path: r.path,
          method: r.method,
          url: `/r${r.path}`,
          statusCode: r.statusCode || 200,
        })),
      },
      {
        status: 404,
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

export async function GET(req: Request, props: { params: Promise<{ slug: string[] }> }) {
  return handleRequest(req, props);
}

export async function POST(req: Request, props: { params: Promise<{ slug: string[] }> }) {
  return handleRequest(req, props);
}

export async function PUT(req: Request, props: { params: Promise<{ slug: string[] }> }) {
  return handleRequest(req, props);
}

export async function DELETE(req: Request, props: { params: Promise<{ slug: string[] }> }) {
  return handleRequest(req, props);
}

export async function PATCH(req: Request, props: { params: Promise<{ slug: string[] }> }) {
  return handleRequest(req, props);
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "*",
    },
  });
}
