import { app } from "@neshvo/api/app";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return app.fetch(request);
}
