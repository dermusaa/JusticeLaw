import { createApp } from "./app.js";
import { env } from "./config/env.js";

import { retryAudit } from "./services/auditService.js";
import { retryMail } from "./services/mailService.js";
import { retryScans } from "./services/scanService.js";

for (const work of [retryMail, retryScans, retryAudit]) {
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try { await work(); }
    catch { console.error("Background job failed", work.name); }
    finally { busy = false; }
  };
  setInterval(tick, 15000).unref();
  void tick();
}

import { purgeExpired } from "./services/sessionService.js";

// Hourly cleanup of expired sessions and used/expired one-time tokens.
setInterval(() => purgeExpired().catch((e) => console.error("Session cleanup failed", e.code)), 60 * 60 * 1000).unref();

createApp().listen(env.PORT, env.HOST, () => console.log(`JusticeLaw API listening on :${env.PORT}`));
