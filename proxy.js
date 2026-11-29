import { COOKIE_NAME, readCookie, verifyToken } from './lib/auth.mjs';

export default function proxy(request) {
  const url = new URL(request.url);
  const isAuthenticated = verifyToken(readCookie(request, COOKIE_NAME));
  const isAppPath = ['/app', '/app.html', '/soundboard', '/soundboard.html'].includes(url.pathname);

  if (isAppPath && !isAuthenticated) {
    return Response.redirect(new URL('/', request.url), 307);
  }

  if (url.pathname === '/' && isAuthenticated) {
    return Response.redirect(new URL('/app.html', request.url), 307);
  }
}

export const config = {
  matcher: ['/', '/app', '/app.html', '/soundboard', '/soundboard.html'],
};
