import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;
  const role = request.cookies.get('role')?.value;
  const pathname = request.nextUrl.pathname;

  // Halaman publik — bebas diakses tanpa login
  const publicPaths = ['/', '/home', '/login'];
  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // Halaman private — wajib login (punya token)
  if (!token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  const roleHome: Record<string, string> = {
    admin: '/dashboard-admin',
    akademik: '/dashboard-akademik',
    dokter: '/dashboard-dokter',
  };

  const requiredRole = pathname.startsWith('/dashboard-admin')
    ? 'admin'
    : pathname.startsWith('/dashboard-akademik')
    ? 'akademik'
    : pathname.startsWith('/dashboard-dokter')
    ? 'dokter'
    : null;

  if (requiredRole && role !== requiredRole) {
    return NextResponse.redirect(new URL(roleHome[role || ''] || '/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
