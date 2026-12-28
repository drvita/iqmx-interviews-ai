export const APP_NAME = "TalentFlow AI";

export function getTelegramBotUsername(): string {
  return (process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || "").trim().replace(/^@/, "");
}

export function getTelegramBotUrl(): string {
  const username = getTelegramBotUsername();
  return username ? `https://t.me/${username}` : "https://telegram.org";
}
