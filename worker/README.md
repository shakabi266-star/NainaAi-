# Naina AI Video API — starter backend

This is the first backend scaffold. It is **not deployed yet** and does not generate videos.

## Included
- `GET /api/health` — reports API and binding status.
- `POST /api/dataset` — records a permitted video/prompt dataset entry in Cloudflare D1.
- `schema.sql` — initial dataset table.
- `wrangler.toml` — Cloudflare Worker configuration template.

## Dataset request
```json
{
  "title": "Example clip",
  "prompt": "A paper plane gliding across a bright room",
  "videoUrl": "https://example.com/video.mp4",
  "permission": true
}
```

The API stores a metadata URL only. A secure upload flow, user authentication, moderation dashboard, and model inference provider must be added before public launch.

## Setup outline
1. Create a Cloudflare Worker named `naina-ai-video-api`.
2. Create a D1 database and run `schema.sql`.
3. Add the D1 binding named `DB` in Worker settings.
4. Add an R2 bucket and binding named `VIDEOS` when video storage is implemented.
5. Deploy, then test `/api/health`.

Do not commit API tokens, passwords, or private keys.
