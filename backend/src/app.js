import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { resolve, sep } from "node:path";
import { env } from "./config/env.js";
import { securityHeaders, corsPolicy, apiLimiter } from "./middleware/security.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";
import { attachUser, originCheck, csrfProtect } from "./middleware/auth.js";
import { siteRoutes } from "./routes/siteRoutes.js";
import routes from "./routes/index.js";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY_HOPS); // number of reverse proxies in front of the API
  if (env.NODE_ENV !== "test") app.use(morgan(env.NODE_ENV === "production" ? ":method :status :response-time ms" : "dev"));
  app.use("/api", securityHeaders, corsPolicy);
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.use("/api", apiLimiter, originCheck, attachUser, csrfProtect, routes, notFound);
  if (env.FRONTEND_DIST) {
    const directory = resolve(env.FRONTEND_DIST);
    app.use(helmet({
      referrerPolicy: { policy: "no-referrer" },
      contentSecurityPolicy: {
        directives: {
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          connectSrc: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: env.NODE_ENV === "production" ? [] : null,
        },
      },
    }));
    app.use(siteRoutes(directory));
    app.use(express.static(directory, {
      setHeaders(res, file) {
        const immutable = file.startsWith(resolve(directory, "assets") + sep);
        res.set("Cache-Control", immutable ? "public, max-age=31536000, immutable" : "no-cache");
      },
    }));
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
