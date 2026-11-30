import { NextResponse } from "next/server";
import { getRoutesCollection } from "@/lib/db";
import { normalizePath } from "@/lib/pathUtils";

export async function GET() {
  try {
    const routesCollection = await getRoutesCollection();
    const routes = await routesCollection.find().sort({ createdAt: -1 }).toArray();

    const formattedRoutes = routes.map((r) => ({
      id: String(r._id),
      name: r.name || r.path,
      path: r.path,
      method: r.method,
      statusCode: r.statusCode || 200,
      responseJson: r.responseJson,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      total: formattedRoutes.length,
      routes: formattedRoutes,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch routes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, path, method, statusCode, responseJson } = body;

    if (!path || !path.trim()) {
      return NextResponse.json(
        { error: "Route path is required (e.g. /my-data or /users)" },
        { status: 400 }
      );
    }

    if (responseJson === undefined || responseJson === null) {
      return NextResponse.json(
        { error: "JSON response payload is required." },
        { status: 400 }
      );
    }

    let parsedJson = responseJson;
    if (typeof responseJson === "string") {
      try {
        parsedJson = JSON.parse(responseJson);
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON format. Please ensure your response payload is valid JSON." },
          { status: 400 }
        );
      }
    }

    const routesCollection = await getRoutesCollection();
    const normalizedPath = normalizePath(path);
    const normalizedMethod = (method || "GET").toUpperCase();
    const code = Number(statusCode) || 200;
    const routeName = name?.trim() || normalizedPath;
    const now = new Date();

    // Check if route with same path & method exists; if so, update it
    const existing = await routesCollection.findOne({
      path: normalizedPath,
      method: normalizedMethod,
    });

    let savedId: string;
    if (existing) {
      await routesCollection.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: routeName,
            statusCode: code,
            responseJson: parsedJson,
            updatedAt: now,
          },
        }
      );
      savedId = String(existing._id);
    } else {
      const result = await routesCollection.insertOne({
        name: routeName,
        path: normalizedPath,
        method: normalizedMethod,
        statusCode: code,
        responseJson: parsedJson,
        createdAt: now,
        updatedAt: now,
      });
      savedId = String(result.insertedId);
    }

    return NextResponse.json(
      {
        message: "Route created successfully",
        route: {
          id: savedId,
          name: routeName,
          path: normalizedPath,
          method: normalizedMethod,
          statusCode: code,
          responseJson: parsedJson,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create route";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
