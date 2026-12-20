const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function reply(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), { status, headers: JSON_HEADERS });
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGIN || "*").split(",").map(x => x.trim());
  return {
    "access-control-allow-origin": allowed.includes("*") || allowed.includes(origin) ? (allowed.includes("*") ? "*" : origin) : "null",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-max-age": "86400"
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    let response;
    if (url.pathname === "/" || url.pathname === "/api/health") {
      response = reply({
        ok: true,
        service: "Naina AI Video API",
        version: "0.1.0",
        storageConfigured: Boolean(env.VIDEOS),
        databaseConfigured: Boolean(env.DB),
        routes: ["GET /api/health", "POST /api/dataset"]
      });
    } else if (url.pathname === "/api/dataset" && request.method === "POST") {
      if (!env.DB) response = reply({ ok: false, error: "Database binding DB is not configured yet." }, 503);
      else {
        try {
          const body = await request.json();
          const title = String(body.title || "").trim().slice(0, 120);
          const prompt = String(body.prompt || "").trim().slice(0, 2000);
          const videoUrl = String(body.videoUrl || "").trim().slice(0, 1000);
          const permission = body.permission === true;
          if (!title || !prompt || !videoUrl) response = reply({ ok: false, error: "title, prompt and videoUrl are required." }, 400);
          else if (!permission) response = reply({ ok: false, error: "Explicit permission is required before submitting a dataset item." }, 400);
          else {
            const id = crypto.randomUUID();
            await env.DB.prepare(
              "INSERT INTO dataset_items (id, title, prompt, video_url, permission, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', datetime('now'))"
            ).bind(id, title, prompt, videoUrl, 1).run();
            response = reply({ ok: true, id, status: "pending_review" }, 201);
          }
        } catch {
          response = reply({ ok: false, error: "Invalid JSON or database request failed." }, 400);
        }
      }
    } else {
      response = reply({ ok: false, error: "Route not found." }, 404);
    }

    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(cors)) headers.set(key, value);
    return new Response(response.body, { status: response.status, headers });
  }
};
