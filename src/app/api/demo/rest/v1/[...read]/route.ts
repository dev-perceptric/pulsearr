import { answerDemo } from "@/lib/demoReads";

// What the public demo's screens read (docs/demo.md). No sign-in: it only ever answers for the made-up company.

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ read: string[] }> };
export const GET = async (request: Request, { params }: Ctx) => answerDemo(request, (await params).read);
export const POST = async (request: Request, { params }: Ctx) => answerDemo(request, (await params).read);
