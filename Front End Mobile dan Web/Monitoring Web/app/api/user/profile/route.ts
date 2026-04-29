import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get("authorization") || "";
    const backendUrl = process.env.API_URL || "http://localhost:8000";

    const res = await fetch(`${backendUrl}/api/web/user/profile`, {
      method: "GET",
      headers: {
        Authorization: token,
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      return NextResponse.json(
        {
          success: false,
          message: data?.message || "Gagal mengambil profil.",
        },
        { status: res.status }
      );
    }

    return NextResponse.json({
      success: true,
      data: data?.data || data,
    });
  } catch (error) {
    console.error("API profile error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal mengambil profil.",
      },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const token = req.headers.get("authorization") || "";
    const backendUrl = process.env.API_URL || "http://localhost:8000";
    const body = await req.json();

    const res = await fetch(`${backendUrl}/api/web/user/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: token,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json().catch(() => null);

    return NextResponse.json(
      {
        success: res.ok,
        message:
          data?.message ||
          (res.ok ? "Profil berhasil diperbarui." : "Gagal update profil."),
        data: data?.data || data,
      },
      { status: res.status }
    );
  } catch (error) {
    console.error("API profile update error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal update profil.",
      },
      { status: 500 }
    );
  }
}