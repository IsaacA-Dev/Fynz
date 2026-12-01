import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'

// /recuperar debe ser público: el enlace de Supabase llega sin sesión
// y la página canjea el código para crear la sesión de recuperación.
// /demo también es público y, a diferencia del resto, no debe tocar Supabase.
const RUTAS_PUBLICAS = new Set(['/login', '/recuperar', '/demo'])

export async function proxy(request: NextRequest) {
  // La demo vive enteramente en memoria: se responde antes de crear el
  // cliente de Supabase para no hacer lecturas de sesión ni gastar cuota.
  const rutaDemo =
    request.nextUrl.pathname === '/demo' ||
    request.nextUrl.pathname === '/demo/'
  if (rutaDemo) {
    return NextResponse.next()
  }

  const supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            supabaseResponse.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && !RUTAS_PUBLICAS.has(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && request.nextUrl.pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return supabaseResponse
}

export const config = {
  // El manifest, los iconos y el service worker PWA deben ser públicos para
  // que el navegador pueda instalar la app incluso antes de iniciar sesión.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
