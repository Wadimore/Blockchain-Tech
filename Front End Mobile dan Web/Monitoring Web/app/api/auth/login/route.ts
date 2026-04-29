import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Username dan password wajib diisi.",
        },
        { status: 400 }
      );
    }

    const backendUrl = process.env.API_URL || "http://localhost:8000";

    const res = await fetch(`${backendUrl}/api/web/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
      signal: AbortSignal.timeout(10000),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        {
          success: false,
          message: data?.message || "Login gagal.",
        },
        { status: res.status }
      );
    }

    const token = data?.token || "";
    const role = data?.role || data?.user?.role || "";
    const user = data?.user || null;

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Token tidak ditemukan dari server backend.",
        },
        { status: 500 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: data?.message || "Login berhasil.",
      token,
      role,
      user,
    });

    response.cookies.set("token", token, {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    response.cookies.set("role", role, {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    response.cookies.set("user_name", user?.name || "", {
      httpOnly: false,
      secure: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("API login error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Gagal menghubungi server.",
      },
      { status: 500 }
    );
  }
}