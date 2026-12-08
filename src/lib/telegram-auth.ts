import crypto from "crypto";

export type TelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

/**
 * Validate Telegram WebApp initData per official docs:
 * data_check_string = sorted key=<value> lines joined by \n (excluding hash)
 * secret_key = HMAC_SHA256(bot_token, key="WebAppData")
 * hash === hex(HMAC_SHA256(data_check_string, secret_key))
 */
export function validateTelegramInitData(
  initData: string,
  botToken: string
): { ok: boolean; user?: TelegramUser; reason?: string } {
  try {
    if (!initData || !botToken) return { ok: false, reason: "missing" };
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) return { ok: false, reason: "no-hash" };
    const pairs: string[] = [];
    params.forEach((value, key) => {
      if (key === "hash") return;
      pairs.push(`${key}=${value}`);
    });
    pairs.sort();
    const dataCheckString = pairs.join("\n");
    const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
    const computed = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
    if (computed !== hash) return { ok: false, reason: "bad-hash" };
    // check auth_date freshness (24h)
    const authDate = Number(params.get("auth_date") ?? 0);
    if (authDate && Date.now() / 1000 - authDate > 86400) {
      return { ok: false, reason: "expired" };
    }
    const userRaw = params.get("user");
    if (userRaw) {
      const user = JSON.parse(userRaw) as TelegramUser;
      return { ok: true, user };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "error" };
  }
}
