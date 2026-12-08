import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "../../../lib/supabase/database.types";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const requestedNext = request.nextUrl.searchParams.get("next");
  const next = requestedNext === "/reset-password" ? requestedNext : "/";
  const failed = new URL(next, request.url);
  failed.searchParams.set("auth", "error");
  const response = NextResponse.redirect(new URL(next, request.url));
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (request.nextUrl.searchParams.has("error_code") || request.nextUrl.searchParams.has("error")) {
    const errorCode = request.nextUrl.searchParams.get("error_code") || "link_invalid";
    failed.searchParams.set("error_code", errorCode);
    return NextResponse.redirect(failed);
  }
  if (!code || !url || !key) return NextResponse.redirect(failed);

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(failed);
  return response;
}
