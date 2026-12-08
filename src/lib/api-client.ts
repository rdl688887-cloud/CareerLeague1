"use client";
// Frontend API helper: attaches user session, handles JSON + errors.
export function getSessionUserId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("cl1_user_id");
}

export function setSessionUserId(id: string | number) {
  localStorage.setItem("cl1_user_id", String(id));
}

export function clearSession() {
  localStorage.removeItem("cl1_user_id");
}

export function getTelegramInitData(): string {
  if (typeof window === "undefined") return "";
  const w = window as unknown as {
    Telegram?: { WebApp?: { initData?: string; initDataUnsafe?: unknown } };
  };
  return w.Telegram?.WebApp?.initData ?? "";
}

export function getTelegramUserFallback(): {
  telegramId: string;
  firstName: string;
  username: string;
  photoUrl: string;
} | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    Telegram?: { WebApp?: { initDataUnsafe?: { user?: Record<string, unknown> } } };
  };
  const u = w.Telegram?.WebApp?.initDataUnsafe?.user;
  if (u && typeof u.id !== "undefined") {
    return {
      telegramId: String(u.id),
      firstName: String(u.first_name ?? "بازیکن"),
      username: String(u.username ?? ""),
      photoUrl: String(u.photo_url ?? ""),
    };
  }
  return null;
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit & { userId?: string | number } = {}
): Promise<T> {
  const uid = options.userId ?? getSessionUserId() ?? "";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (uid) headers["x-user-id"] = String(uid);
  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text };
  }
  if (!res.ok) {
    const msg =
      (data as { error?: string })?.error ?? `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export function haptic(kind: "light" | "medium" | "heavy" | "success" | "error" = "light") {
  try {
    const w = window as unknown as {
      Telegram?: { WebApp?: { HapticFeedback?: { impactOccurred?: (k: string) => void; notificationOccurred?: (k: string) => void } } };
    };
    const hf = w.Telegram?.WebApp?.HapticFeedback;
    if (!hf) return;
    if (kind === "success" || kind === "error") hf.notificationOccurred?.(kind);
    else hf.impactOccurred?.(kind);
  } catch {
    /* noop */
  }
}
