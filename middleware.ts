import { NextFetchEvent, NextRequest, NextResponse } from 'next/server';
import { NextRequestWithAuth, withAuth } from 'next-auth/middleware';

// This site does not run WordPress or PHP. Requests for these paths come from
// vulnerability scanners, so they get an empty 404 instead of a rendered page.
const SCANNER_PATH =
  /^\/(?:wp-(?:admin|content|includes|json|login)(?=[/.]|$)|xmlrpc\.php|\.env|\.git(?=\/|$))/i;

const adminAuth = withAuth({
  callbacks: {
    authorized: ({ token, req }) => {
      // Don't protect login page
      if (req.nextUrl.pathname === '/admin/login') {
        return true;
      }
      // Protect admin routes
      if (req.nextUrl.pathname.startsWith('/admin')) {
        return token?.role === 'admin';
      }
      return true;
    },
  },
});

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (SCANNER_PATH.test(req.nextUrl.pathname)) {
    return new NextResponse(null, {
      status: 404,
      headers: { 'Cache-Control': 'public, max-age=3600' },
    });
  }
  return adminAuth(req as NextRequestWithAuth, event);
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/wp-admin/:path*',
    '/wp-content/:path*',
    '/wp-includes/:path*',
    '/wp-json/:path*',
    '/wp-login.php',
    '/xmlrpc.php',
    '/(\\.env.*)',
    '/.git/:path*',
  ],
};
