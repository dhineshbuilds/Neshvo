import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import { prisma } from "./prisma";
import { verifyNeonToken } from "./neon";

export interface AppUser {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

function normalizeNeonSessionTokens(rawToken: string): string[] {
  const cleanToken = decodeURIComponent(rawToken).replace(/^s:/, "").split(".")[0];
  return Array.from(new Set([cleanToken, rawToken])).filter(Boolean);
}

async function upsertNeonUser(user: {
  name: string | null;
  email: string;
  image: string | null;
}): Promise<AppUser> {
  const email = user.email.toLowerCase().trim();
  const dbUser = await prisma.user.upsert({
    where: { email },
    update: {
      ...(user.name ? { name: user.name } : {}),
      ...(user.image ? { image: user.image } : {}),
    },
    create: {
      email,
      name: user.name || email.split("@")[0],
      image: user.image,
    },
  });
  return { id: dbUser.id, name: dbUser.name, email: dbUser.email, image: dbUser.image };
}

export async function getUserFromNeonSessionToken(rawToken: string): Promise<AppUser | null> {
  if (!rawToken) return null;

  try {
    for (const token of normalizeNeonSessionTokens(rawToken)) {
      const rows = await prisma.$queryRawUnsafe<
        Array<{ id: string; name: string | null; email: string | null; image: string | null }>
      >(
        `SELECT u.id, u.name, u.email, u.image
         FROM neon_auth.session s
         JOIN neon_auth.user u ON s."userId" = u.id
         WHERE s.token = $1
           AND s."expiresAt" > NOW()
           AND u."emailVerified" = TRUE
         LIMIT 1;`,
        token
      );

      if (rows && rows.length > 0 && rows[0].email) {
        return upsertNeonUser({
          name: rows[0].name,
          email: rows[0].email,
          image: rows[0].image,
        });
      }
    }
  } catch {
    // Fall through to JWT verification
  }

  try {
    const verified = await verifyNeonToken(rawToken);
    if (verified?.email && verified.emailVerified) {
      return upsertNeonUser({
        name: verified.name || null,
        email: verified.email,
        image: null,
      });
    }
  } catch {
    // Not a verifiable JWT
  }

  return null;
}

export async function getRequestUser(c: Context): Promise<AppUser | null> {
  const authHeader = c.req.header("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    const user = await getUserFromNeonSessionToken(bearer);
    if (user) return user;
  }

  const cookieCandidates = [
    getCookie(c, "__Secure-better-auth.session_token"),
    getCookie(c, "better-auth.session_token"),
    getCookie(c, "__Secure-neon-auth.session_token"),
    getCookie(c, "neon-auth.session_token"),
  ].filter(Boolean) as string[];

  for (const token of cookieCandidates) {
    const user = await getUserFromNeonSessionToken(token);
    if (user) return user;
  }

  return null;
}
