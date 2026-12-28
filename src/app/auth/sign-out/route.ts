import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { createClient } from "@/utils/supabase/server";

export async function POST(request: Request) {
  const supabase = createClient(await cookies());
  await supabase.auth.signOut();
  const url = new URL("/", request.url);
  const response = NextResponse.redirect(url, { status: 303 });
  // Leave nothing of the session behind in this browser: auth and analytics
  // cookies, Web Storage, and cached authenticated pages.
  response.headers.set("Clear-Site-Data", '"cache", "cookies", "storage"');
  return response;
}
