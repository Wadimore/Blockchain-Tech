import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;

  if (!token && !request.nextUrl.pathname.startsWith('/')) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // Decode token to get role (simplified - in production use proper JWT verification)
  if (token) {
    try {
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      const role = payload.role;

      if (role === 'admin' && request.nextUrl.pathname.startsWith('/(academic)')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      if (role === 'academic' && request.nextUrl.pathname.startsWith('/(admin)')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    } catch {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
