import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config();

import { serve } from "@hono/node-server";
import { app } from "./app";

const port = Number(process.env.API_PORT || 4000);

console.log(`[neshvo-api] Hono backend listening on http://localhost:${port}`);
serve({
  fetch: app.fetch,
  port,
});
