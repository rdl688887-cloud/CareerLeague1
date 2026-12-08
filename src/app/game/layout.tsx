"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { TopBar, BottomNav, useTelegram } from "@/components/ui";
import { api, getSessionUserId } from "@/lib/api-client";

export default function GameLayout({ children }: { children: React.ReactNode }) {
  useTelegram();
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<{
    user: { firstName: string; coins: number; vipUntil: string | null; theme: string };
    club: { faName: string; shortName: string; color1: string; color2: string; balance: number } | null;
    unread: number;
  } | null>(null);

  useEffect(() => {
    if (!getSessionUserId()) {
      router.push("/");
      return;
    }
    api<{ user: { clubId: number | null } }>("/api/me")
      .then((m) => {
        if (!m.user.clubId) router.push("/clubs");
      })
      .catch(() => router.push("/"));
  }, [router]);

  useEffect(() => {
    // refresh header data on navigation
    if (!getSessionUserId()) return;
    api<typeof me>("/api/me").then(setMe).catch(() => {});
  }, [pathname]);

  useEffect(() => {
    if (me?.user?.theme) {
      document.body.className = `theme-${me.user.theme}`;
    }
  }, [me?.user?.theme]);

  return (
    <div className={`cl-app min-h-screen theme-${me?.user?.theme ?? "emerald"}`}>
      <TopBar
        user={me?.user ?? null}
        club={me?.club ?? null}
        unread={me?.unread ?? 0}
        onBell={() => router.push("/game/more?tab=notif")}
      />
      <div className="bottom-safe mx-auto max-w-[520px] space-y-3 p-3">{children}</div>
      <BottomNav />
    </div>
  );
}
