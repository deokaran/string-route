import { NextResponse } from "next/server";
import { getRoutesCollection, ObjectId } from "@/lib/db";

export async function DELETE(
  _req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const routesCollection = await getRoutesCollection();

    let query;
    try {
      query = { _id: new ObjectId(id) };
    } catch {
      return NextResponse.json({ error: "Invalid route ID" }, { status: 400 });
    }

    const result = await routesCollection.deleteOne(query);
    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Route not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Route deleted successfully" });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to delete route";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await props.params;
    const body = await req.json();

    if (body.responseJson && typeof body.responseJson === "string") {
      try {
        body.responseJson = JSON.parse(body.responseJson);
      } catch {
        return NextResponse.json(
          { error: "Invalid JSON format in response payload." },
          { status: 400 }
        );
      }
    }

    const routesCollection = await getRoutesCollection();

    let query;
    try {
      query = { _id: new ObjectId(id) };
    } catch {
      return NextResponse.json({ error: "Invalid route ID" }, { status: 400 });
    }

    const updateData = {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.path !== undefined ? { path: body.path } : {}),
      ...(body.method !== undefined ? { method: body.method.toUpperCase() } : {}),
      ...(body.statusCode !== undefined ? { statusCode: Number(body.statusCode) } : {}),
      ...(body.responseJson !== undefined ? { responseJson: body.responseJson } : {}),
      updatedAt: new Date(),
    };

    const result = await routesCollection.findOneAndUpdate(
      query,
      { $set: updateData },
      { returnDocument: "after" }
    );

    if (!result) {
      return NextResponse.json({ error: "Route not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Route updated successfully",
      route: {
        id: String(result._id),
        name: result.name,
        path: result.path,
        method: result.method,
        statusCode: result.statusCode,
        responseJson: result.responseJson,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update route";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
