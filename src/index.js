// Cue: static teleprompter (public/) plus one endpoint for the optional email signup.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function subscribe(request, env) {
  let data;
  try { data = await request.json(); } catch { return json({ ok: false, error: "bad_request" }, 400); }
  if (data.website) return json({ ok: true }); // honeypot: bots fill hidden fields
  const email = String(data.email || "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return json({ ok: false, error: "invalid_email" }, 400);
  const source = String(data.source || "").slice(0, 40) || null;
  await env.DB.prepare("INSERT INTO subscribers (email, source) VALUES (?, ?) ON CONFLICT(email) DO NOTHING")
    .bind(email, source).run();
  return json({ ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/subscribe") {
      if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
      try { return await subscribe(request, env); }
      catch (e) { return json({ ok: false, error: "server_error" }, 500); }
    }
    return env.ASSETS.fetch(request);
  },
};
