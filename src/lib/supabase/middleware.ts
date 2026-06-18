import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabaseEnv } from "@/lib/supabase/env";

const authRoutes = ["/login", "/signup"];

function isAuthRoute(pathname: string) {
  return authRoutes.includes(pathname);
}

export async function updateSession(request: NextRequest) {
  const env = getSupabaseEnv();

  if (!env) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (pathname === "/onboarding" || pathname === "/pending")) {
    const url = request.nextUrl.clone();
    url.pathname = "/signup";
    return NextResponse.redirect(url);
  }

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select(
        "username, facebook_handle, instagram_handle, verification_status",
      )
      .eq("id", user.id)
      .single();

    if (isAuthRoute(pathname) && profile) {
      const url = request.nextUrl.clone();

      if (profile.verification_status === "approved") {
        url.pathname = "/";
      } else if (profile.verification_status === "pending") {
        url.pathname = "/pending";
      } else {
        url.pathname = "/onboarding";
      }

      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
