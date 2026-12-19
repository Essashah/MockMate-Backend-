import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

// Completes magic-link and email-confirmation sign-ins (PKCE code exchange).
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl;
    const code = searchParams.get("code");

    if (code) {
        const supabase = await createClient();
        const {error} = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            return NextResponse.redirect(
                new URL(safeNextPath(searchParams.get("next")), origin),
            );
        }
    }
    return NextResponse.redirect(new URL("/login?error=link", origin));
}

