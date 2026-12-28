# Drive with AI Coach

A 3D UK practical driving test simulator for the web, with a grumpy AI coach. Available in English, Vietnamese, French and German.

Live site: https://drive-with-ai-coach.pages.dev

## Files

- `index.html`: page template (styles and markup)
- `app.js`: the 3D simulation, the coach engine and the UI
- `coach3d.js`: the talking 3D coach head
- `tutor-rules.js`: every coach line in 4 languages, difficulty settings, journey, SEO text and the site URL
- `build.js`: generates `dist/` with one pre-rendered page per page and language, plus `sitemap.xml` and `robots.txt`
- `functions/api/players.js`: counts players for the About page banner (Cloudflare Pages Function)
- `wrangler.toml`: Cloudflare settings, including the player count databases (live and preview)
- `database/`: draft Supabase schema, and `players_d1.sql` for the player count

## Build

```
node build.js
```

No dependencies. The output goes to `dist/`.

## Deploy

Cloudflare Pages builds this repo on every push to `main`:

- Build command: `node build.js`
- Output directory: `dist`
