// Retry only an explicit authentication rejection, never a failed mutation
// whose outcome is unknown. Callers must use replayable bodies (e.g. JSON).
export function createSessionFetch(
  recoverSession: () => Promise<boolean>,
  request: typeof fetch = (...args) => fetch(...args)
) {
  let recovery: Promise<boolean> | null = null;
  return async (url: string, init?: RequestInit): Promise<Response> => {
    const response = await request(url, { ...init, credentials: "same-origin" });
    if (response.status !== 401) return response;
    if (!recovery) {
      recovery = recoverSession().catch(() => false).finally(() => { recovery = null; });
    }
    if (!await recovery) return response;
    return request(url, { ...init, credentials: "same-origin" });
  };
}

export const fetchWithAppSession = createSessionFetch(async () => {
  const [{ authClient }, { useAuthStore }] = await Promise.all([
    import("./neon"), import("./auth-store"),
  ]);
  const expectedUserId = useAuthStore.getState().user?.id;
  const result = await authClient.getSession({ query: { disableCookieCache: true } });
  const session = result?.data?.session as { token?: unknown; access_token?: unknown } | null;
  const token = typeof session?.token === "string" ? session.token : session?.access_token;
  if (typeof token !== "string" || !token) return false;
  const response = await fetch("/api/auth/sync-session", {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ session: { token } }),
  });
  if (!response.ok) return false;
  const data = await response.json() as { user?: { id?: string } };
  // Never replay a credentials update under a different signed-in account.
  return Boolean(data.user?.id && (!expectedUserId || data.user.id === expectedUserId));
});
