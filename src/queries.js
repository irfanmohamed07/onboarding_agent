import { config } from "./config.js";
import { pool } from "./db.js";

const { usersTable, onboardingColumn, nameColumn, emailColumn, createdAtColumn } =
  config;

/** Users where onboarding is false. */
function baseSelect(daysAgo = null, dateMode = "exact") {
  const conditions = [`${onboardingColumn} IS NOT TRUE`];
  const params = [];

  if (daysAgo !== null) {
    params.push(daysAgo);
    const operator = dateMode === "olderOrEqual" ? "<=" : "=";
    conditions.push(
      `(${createdAtColumn}::date ${operator} (CURRENT_DATE - ($1::int * INTERVAL '1 day'))::date)`
    );
  }

  const sql = `
    SELECT ${nameColumn} AS name, ${emailColumn} AS email
    FROM ${usersTable}
    WHERE ${conditions.join(" AND ")}
    ORDER BY ${createdAtColumn} ASC
  `;

  return { sql, params };
}

export async function findIncompleteOnboarding(daysAgo = null) {
  const { sql, params } = baseSelect(daysAgo);
  const { rows } = await pool.query(sql, params);
  return rows;
}

export async function findIncompleteOnboardingOlderOrEqual(daysAgo) {
  const { sql, params } = baseSelect(daysAgo, "olderOrEqual");
  const { rows } = await pool.query(sql, params);
  return rows;
}
