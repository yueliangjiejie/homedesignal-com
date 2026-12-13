// Privacy, "Your Files": a quality-kept upload is "kept for at most 1 day ...
// and then deleted automatically with the deletion checked". This module is
// that deletion: it lists every object under bench/cloud/, checks each keep's
// age from its key (bench/cloud/<kept-at-ms>/<hex>/<file>), deletes the
// expired keep's whole folder, and logs the counts so the check is visible in
// the Worker's logs. Runs from the hourly cron (worker.mjs scheduled) and
// after each cloud render, so the promise holds even where crons lag.
export const QUALITY_PREFIX = "bench/cloud/";

export async function sweepQualityUploads(env, retentionDays = 1, now = Date.now()) {
  if (!env?.BENCH || !(retentionDays > 0)) return { checked: 0, deleted: 0, prefixes: 0 };
  const cutoff = now - retentionDays * 86400000;
  const expired = new Set();
  let checked = 0;
  let cursor;
  for (;;) {
    const page = await env.BENCH.list({ prefix: QUALITY_PREFIX, cursor });
    for (const object of page.objects ?? []) {
      checked += 1;
      const keptAt = Number(object.key.split("/")[2]);
      if (Number.isFinite(keptAt) && keptAt < cutoff) {
        expired.add(object.key.split("/").slice(0, 3).join("/") + "/");
      }
    }
    if (!page.truncated) break;
    cursor = page.cursor;
  }
  let deleted = 0;
  for (const prefix of expired) {
    let inner;
    for (;;) {
      const page = await env.BENCH.list({ prefix, cursor: inner });
      await Promise.all((page.objects ?? []).map((object) => env.BENCH.delete(object.key)));
      deleted += page.objects?.length ?? 0;
      if (!page.truncated) break;
      inner = page.cursor;
    }
  }
  console.log(`quality_sweep_checked:${checked}`);
  console.log(`quality_sweep_deleted_prefixes:${expired.size}`);
  console.log(`quality_sweep_deleted:${deleted}`);
  return { checked, deleted, prefixes: expired.size };
}
