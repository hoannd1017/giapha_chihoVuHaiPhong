import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
const publicPaths = ["/", "/about", "/setup", "/missing-db-config"];

export async function updateSession(request: NextRequest) {
  if (!supabaseUrl || !supabaseKey) {
    if (request.nextUrl.pathname !== "/missing-db-config") {
      const url = request.nextUrl.clone();
      url.pathname = "/missing-db-config";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  if (publicPaths.includes(request.nextUrl.pathname)) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(supabaseUrl!, supabaseKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
        if (cookiesToSet.length > 0) {
          supabaseResponse.headers.set(
            "Cache-Control",
            "private, no-store, max-age=0, must-revalidate",
          );
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const withAuthCookies = (response: NextResponse) => {
    const authCookies = supabaseResponse.cookies.getAll();
    if (authCookies.length > 0) {
      authCookies.forEach((cookie) => response.cookies.set(cookie));
      response.headers.set(
        "Cache-Control",
        "private, no-store, max-age=0, must-revalidate",
      );
    }
    return response;
  };

  const isProtectedPath = request.nextUrl.pathname.startsWith("/dashboard");
  const isLoginPage = request.nextUrl.pathname.startsWith("/login");

  if (isProtectedPath && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return withAuthCookies(NextResponse.redirect(url));
  }

  if (isLoginPage && user) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return withAuthCookies(NextResponse.redirect(url));
  }

  return supabaseResponse;
}
