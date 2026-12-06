/**
 * GET   /api/users/[id]/avatar?v=<version> — the stored picture as an image (immutable cache)
 * PATCH /api/users/[id]/avatar             — Body: { avatarUrl: string } (a data URL)
 */

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { requireOwner } from "@/lib/authSession";
import { MAX_AVATAR_CHARS, avatarSrc } from "@/lib/avatar";

const DATA_URL = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return new NextResponse(null, { status: 404 });
    }

    await dbConnect();
    const user = await User.findById(id).select("+avatarUrl avatarVersion").lean();
    const stored = user?.avatarUrl;
    if (!stored) return new NextResponse(null, { status: 404 });

    // The URL carries the version, so a matching request can be cached for good; a stale
    // or missing version gets a short cache instead.
    const requested = new URL(request.url).searchParams.get("v");
    const versioned = requested !== null && requested === String(user.avatarVersion ?? "");
    const cacheControl = versioned
      ? "public, max-age=31536000, immutable"
      : "public, max-age=300";

    const match = DATA_URL.exec(stored);
    if (!match) {
      // Legacy http(s) avatars: hand the browser the original location.
      if (/^https?:\/\//.test(stored)) {
        return NextResponse.redirect(stored, { status: 302, headers: { "Cache-Control": cacheControl } });
      }
      return new NextResponse(null, { status: 404 });
    }

    const bytes = Buffer.from(match[2], "base64");
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": match[1],
        "Content-Length": String(bytes.length),
        "Cache-Control": cacheControl,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("GET /api/users/[id]/avatar error:", error);
    return new NextResponse(null, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    const { avatarUrl } = await request.json().catch(() => ({}));

    if (!avatarUrl || typeof avatarUrl !== "string" || !DATA_URL.test(avatarUrl)) {
      return NextResponse.json({ error: "Avatar must be a PNG, JPEG, WebP or GIF image" }, { status: 400 });
    }
    if (avatarUrl.length > MAX_AVATAR_CHARS) {
      return NextResponse.json(
        { error: "Image too large. Please choose a smaller picture." },
        { status: 413 }
      );
    }

    await dbConnect();
    const owner = await requireOwner(request, id);
    if (!owner.ok) return NextResponse.json({ error: owner.error, needsPin: owner.needsPin }, { status: owner.status });
    const user = await User.findByIdAndUpdate(
      id,
      { $set: { avatarUrl, avatarVersion: Date.now() } },
      { returnDocument: "after", projection: { _id: 1, avatarVersion: 1 } }
    ).lean();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ avatarUrl: avatarSrc(user) });
  } catch (error) {
    console.error("PATCH /api/users/[id]/avatar error:", error);
    return NextResponse.json(
      { error: "Failed to update avatar" },
      { status: 500 }
    );
  }
}
