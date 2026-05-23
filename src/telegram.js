import { config, telegramConfigured } from "./config.js";

export async function sendTelegramMessage(text) {
  if (!telegramConfigured()) {
    throw new Error(
      "Telegram is not configured. Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID."
    );
  }

  console.log(
    `Sending Telegram notification to chat ${maskChatId(config.telegramChatId)} (${text.length} chars).`
  );

  const url = `https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: config.telegramChatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  const body = await response.json();
  if (!response.ok || !body.ok) {
    console.error("Telegram notification failed:", {
      status: response.status,
      description: body.description ?? response.statusText,
    });

    throw new Error(
      `Telegram API error: ${body.description ?? response.statusText}`
    );
  }

  console.log("Telegram notification sent:", {
    chat: maskChatId(config.telegramChatId),
    messageId: body.result?.message_id,
  });

  return body;
}

export function formatUserList(users, title) {
  if (users.length === 0) {
    return formatNoNewUsers(title);
  }

  const lines = users.map(
    (u, i) =>
      `${i + 1}. <b>${escapeHtml(u.name ?? "Unknown")}</b> — ${escapeHtml(u.email ?? "no email")}`
  );

  return `<b>${title}</b>\n\n${lines.join("\n")}`;
}

export function formatNoNewUsers(title) {
  return `<b>${title}</b>\n\nNo new users found on ${formatDate()}.`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function maskChatId(chatId) {
  const value = String(chatId);
  if (value.length <= 4) {
    return "****";
  }

  return `${"*".repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

function formatDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
