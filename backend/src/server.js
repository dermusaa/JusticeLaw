import { createApp } from "./app.js";
import { env } from "./config/env.js";

import { purgeExpired } from "./services/sessionService.js";

// Hourly cleanup of expired sessions and used/expired one-time tokens.
setInterval(() => purgeExpired().catch((e) => console.error("purge failed:", e.message)), 60 * 60 * 1000).unref();

createApp().listen(env.PORT, env.HOST, () => console.log(`JusticeLaw API listening on :${env.PORT}`));
