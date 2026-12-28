// GoTrue's Send Email hook: it calls this for every sign-in code, invite and email change, signed with
// SEND_EMAIL_HOOK_SECRET. deploy/emails.sh turns it on in the sign-in stack.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { appUrl, emailHookSecret, supabaseUrl } from "../../../../lib/env.ts";
import { handleSigninHook } from "../../../../lib/signinEmail.ts";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { status, body } = await handleSigninHook(request.headers, await request.text(), {
    secret: emailHookSecret(),
    supabaseUrl: supabaseUrl(),
    appUrl: appUrl(),
    template: (name) => readFile(join(process.cwd(), "public", "email-templates", `${name}.html`), "utf8"),
  });
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
