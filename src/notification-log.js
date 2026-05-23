import { pool } from "./db.js";

const TABLE_NAME = "onboarding_notification_log";

let initialized = false;

async function ensureNotificationLog() {
  if (initialized) {
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${TABLE_NAME} (
      check_id text NOT NULL,
      user_key text NOT NULL,
      name text,
      email text,
      notified_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (check_id, user_key)
    )
  `);

  initialized = true;
}

function userKey(user) {
  const email = String(user.email ?? "").trim().toLowerCase();
  if (email) {
    return `email:${email}`;
  }

  const name = String(user.name ?? "").trim().toLowerCase();
  if (name) {
    return `name:${name}`;
  }

  return "unknown";
}

export async function filterPreviouslyNotified(checkId, users) {
  await ensureNotificationLog();

  if (users.length === 0) {
    return [];
  }

  const keyedUsers = users.map((user) => ({
    ...user,
    notificationKey: userKey(user),
  }));

  const keys = keyedUsers.map((user) => user.notificationKey);
  const { rows } = await pool.query(
    `SELECT user_key FROM ${TABLE_NAME} WHERE check_id = $1 AND user_key = ANY($2::text[])`,
    [checkId, keys]
  );
  const sentKeys = new Set(rows.map((row) => row.user_key));

  return keyedUsers.filter((user) => !sentKeys.has(user.notificationKey));
}

export async function markUsersNotified(checkId, users) {
  await ensureNotificationLog();

  if (users.length === 0) {
    return;
  }

  const values = [];
  const params = [];

  users.forEach((user, index) => {
    const offset = index * 4;
    values.push(
      `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`
    );
    params.push(
      checkId,
      user.notificationKey ?? userKey(user),
      user.name ?? null,
      user.email ?? null
    );
  });

  await pool.query(
    `
      INSERT INTO ${TABLE_NAME} (check_id, user_key, name, email)
      VALUES ${values.join(", ")}
      ON CONFLICT (check_id, user_key) DO NOTHING
    `,
    params
  );
}
