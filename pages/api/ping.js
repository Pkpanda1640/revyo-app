import { supabaseAdmin } from "../../lib/supabaseAdmin";

// Ping this every few minutes (cron-job.org). It does two jobs:
//  1. Keeps the Vercel server warm, so customer pages open fast.
//  2. Runs one tiny database read, so Supabase always sees activity and the
//     free project is never paused for being idle.
// The database read is throttled to once every 10 minutes per server instance,
// so the 5-minute pings cost almost nothing. If the database can't be reached
// (for example the project is already paused) it answers 503, which makes
// cron-job.org mark the job as failed and email you.
let lastDbCheck = 0;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const now = Date.now();
  if (now - lastDbCheck < 10 * 60 * 1000) {
    return res.status(200).json({ ok: true, db: "skipped", time: now });
  }
  try {
    const { error } = await supabaseAdmin.from("clients").select("id").limit(1);
    if (error) throw error;
    lastDbCheck = now;
    return res.status(200).json({ ok: true, db: "ok", time: now });
  } catch (e) {
    return res.status(503).json({ ok: false, db: "unreachable", time: now });
  }
}
