import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { decodeJwt } from '@/lib/auth'

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const rawToken = request.cookies.get('auth_token')?.value
  const payload = rawToken ? decodeJwt(rawToken) : null
  
  // Validate token expiration. If expired, treat it as unauthenticated.
  const isExpired = payload?.exp ? Date.now() >= payload.exp * 1000 : false;
  const token = isExpired ? undefined : rawToken;
  const userRole = isExpired ? null : payload?.role // e.g. "Admin", "Interviewer", "Candidate"

  // 1. Admin Routes protection (/admin/*)
  if (pathname.startsWith('/admin')) {
    if (!token || !userRole) {
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.searchParams.set('redirect', `${pathname}${search}`)
      return NextResponse.redirect(loginUrl)
    }

    if (userRole !== 'Admin' && userRole !== 'Interviewer') {
      // Authenticated but not Admin/Interviewer (e.g. Candidate) -> redirect to candidate home
      return NextResponse.redirect(new URL('/candidate', request.url))
    }
  }

  // 2. Candidate Routes protection (/candidate/*)
  if (pathname.startsWith('/candidate')) {
    if (!token || !userRole) {
      const loginUrl = new URL('/auth/login', request.url)
      loginUrl.searchParams.set('redirect', `${pathname}${search}`)
      return NextResponse.redirect(loginUrl)
    }

    if (userRole !== 'Candidate') {
      // Authenticated but not Candidate (e.g. Admin/Interviewer) -> redirect to admin home
      return NextResponse.redirect(new URL('/admin', request.url))
    }
  }

  // 3. Prevent logged in users from visiting auth pages again
  if (pathname === '/login' || pathname === '/auth/login' || pathname === '/auth/create') {
    if (token && userRole) {
      if (userRole === 'Admin' || userRole === 'Interviewer') {
        return NextResponse.redirect(new URL('/admin', request.url))
      } else if (userRole === 'Candidate') {
        return NextResponse.redirect(new URL('/candidate', request.url))
      }
    }
  }

  return NextResponse.next();
}

// Map both names to cover any framework middleware detection conventions
export function proxy(request: NextRequest) {
  return middleware(request)
}

// Match all request paths except api and assets
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
}

