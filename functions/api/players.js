// /api/players: how many people have played.
//   GET                 -> { "count": 123 }
//   POST { "id": uuid } -> counts this browser once, then returns the same shape
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX_NEW_PER_HOUR = 500; // stops a script from inflating the number

const json = (data, status = 200, cache = 'no-store') => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': cache } });
const count = db => db.prepare('select count(*) as n from players').first('n');

export async function onRequestGet({ env }) {
  return json({ count: await count(env.PLAYERS) }, 200, 'public, max-age=30');
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('origin') !== new URL(request.url).origin) return json({ error: 'forbidden' }, 403);
  let id;
  try { id = (await request.json()).id; } catch { /* rejected below */ }
  if (typeof id !== 'string' || !UUID.test(id)) return json({ error: 'bad id' }, 400);

  const db = env.PLAYERS;
  await db.prepare('insert or ignore into players (id) select ?1 where (select count(*) from players where created_at > unixepoch() - 3600) < ?2').bind(id, MAX_NEW_PER_HOUR).run();
  const saved = await db.prepare('select 1 as ok from players where id = ?1').bind(id).first('ok');
  // 429 tells the browser to try again on its next drive
  return json({ count: await count(db) }, saved ? 200 : 429);
}
