import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const pathname = request.nextUrl.pathname;

  // Halaman publik — bebas diakses tanpa login
  const publicPaths = ['/', '/home', '/login'];
  if (publicPaths.includes(pathname) || pathname.startsWith('/verify')) {
    return NextResponse.next();
  }

  // Halaman private — wajib login (punya token)
  // Kedua role (admin & akademik) bebas akses semua halaman
  if (!token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Token ada → langsung masuk, tidak ada pembatasan role
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};