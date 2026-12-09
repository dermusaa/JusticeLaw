import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { securityHeaders, corsPolicy, apiLimiter } from "./middleware/security.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { attachUser, originCheck, csrfProtect } from "./middleware/auth.js";
import routes from "./routes/index.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY_HOPS); // number of reverse proxies in front of the API
  app.use(securityHeaders);
  app.use(corsPolicy);
  if (env.NODE_ENV !== "test") app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  }, apiLimiter, originCheck, attachUser, csrfProtect, routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
