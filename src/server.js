import express from "express";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { runCheck, CHECK_TYPES } from "./checks.js";

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/checks", (_req, res) => {
    res.json({
      checks: Object.values(CHECK_TYPES).map((c) => ({
        id: c.id,
        label: c.label,
        path: `/check/${c.id}`,
      })),
    });
  });

  app.post("/check/:type", async (req, res) => {
    try {
      const notify = req.query.notify !== "false";
      const result = await runCheck(req.params.type, { notify });
      res.json(result);
    } catch (err) {
      res.status(err.message?.startsWith("Unknown check") ? 400 : 500).json({
        error: err.message,
      });
    }
  });

  app.get("/check/:type", async (req, res) => {
    try {
      const notify = req.query.notify === "true";
      const result = await runCheck(req.params.type, { notify });
      res.json(result);
    } catch (err) {
      res.status(err.message?.startsWith("Unknown check") ? 400 : 500).json({
        error: err.message,
      });
    }
  });

  return app;
}

export function startServer() {
  const app = createApp();

  return app.listen(config.port, () => {
    console.log(`Onboarding agent listening on http://localhost:${config.port}`);
    console.log("Checks: GET/POST /check/all | /check/day2 | /check/day3");
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer();
  const { startScheduler } = await import("./scheduler.js");
  startScheduler();
}
