import "dotenv/config";

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function sqlIdentifier(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)) {
    throw new Error(`Invalid SQL identifier for ${name}: ${value}`);
  }
  return value;
}

export const config = {
  databaseUrl: required("DATABASE_URL"),
  usersTable: sqlIdentifier("USERS_TABLE", "users"),
  onboardingColumn: sqlIdentifier("ONBOARDING_COLUMN", "onboarding"),
  nameColumn: sqlIdentifier("NAME_COLUMN", "name"),
  emailColumn: sqlIdentifier("EMAIL_COLUMN", "email"),
  createdAtColumn: sqlIdentifier("CREATED_AT_COLUMN", "created_at"),
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN ?? "",
  telegramChatId: process.env.TELEGRAM_CHAT_ID ?? "",
  port: Number(process.env.PORT ?? 3000),
  schedulerEnabled: process.env.SCHEDULER_ENABLED !== "false",
  schedulerInitialDelayHours: Number(
    process.env.SCHEDULER_INITIAL_DELAY_HOURS ?? 24
  ),
  schedulerIntervalHours: Number(process.env.SCHEDULER_INTERVAL_HOURS ?? 24),
  schedulerChecks: (process.env.SCHEDULER_CHECKS ?? "all")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
};

export function telegramConfigured() {
  return Boolean(config.telegramBotToken && config.telegramChatId);
}
