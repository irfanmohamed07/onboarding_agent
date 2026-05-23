import { config } from "./config.js";
import { runCheck } from "./checks.js";

const HOUR_MS = 60 * 60 * 1000;

let running = false;
let intervalId = null;
let initialTimeoutId = null;

async function runScheduledChecks() {
  if (running) {
    console.log("Scheduled onboarding checks skipped because a run is active.");
    return;
  }

  running = true;
  console.log(
    `Running scheduled onboarding checks: ${config.schedulerChecks.join(", ")}`
  );

  try {
    for (const checkId of config.schedulerChecks) {
      const result = await runCheck(checkId, { notify: true });
      console.log(
        `Scheduled check ${result.check} complete: ${result.count} users found.`
      );
    }
  } catch (err) {
    console.error("Scheduled onboarding checks failed:", err);
  } finally {
    running = false;
  }
}

export function startScheduler() {
  if (!config.schedulerEnabled) {
    console.log("Scheduled onboarding checks are disabled.");
    return;
  }

  const initialDelayMs = config.schedulerInitialDelayHours * HOUR_MS;
  const intervalMs = config.schedulerIntervalHours * HOUR_MS;

  console.log(
    `Scheduled onboarding checks will start in ${config.schedulerInitialDelayHours} hours and repeat every ${config.schedulerIntervalHours} hours.`
  );

  initialTimeoutId = setTimeout(() => {
    runScheduledChecks();
    intervalId = setInterval(runScheduledChecks, intervalMs);
  }, initialDelayMs);
}

export function stopScheduler() {
  if (initialTimeoutId) {
    clearTimeout(initialTimeoutId);
  }

  if (intervalId) {
    clearInterval(intervalId);
  }
}
