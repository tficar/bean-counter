import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Refreshes the auth session on every request.
 *
 * Reading is public — a friend opening the link sees the ranking straight away, and
 * only meets a sign-in when they want to rate something. So this gates just the
 * routes that write; everything else is readable signed out, enforced for real by the
 * anon policies in 0003_public_reads.sql rather than by this redirect.
 *
 * Named `proxy`, not `middleware` — Next 16 renamed the convention.
 *
 * Nothing may run between createServerClient and getUser(): the session cookie is
 * rewritten in that window, and code in between is the classic cause of users being
 * randomly logged out.
 */
const REQUIRES_ACCOUNT = ["/submit"];
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (!user && REQUIRES_ACCOUNT.some((path) => pathname.startsWith(path))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Send them where they were headed once they're through.
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Must be returned as-is: building a fresh response here without copying these
  // cookies puts the browser and server out of sync and kills the session.
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
