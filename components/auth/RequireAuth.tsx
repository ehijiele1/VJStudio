"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/store/AuthContext";

function Splash() {
  return (
    <div className="flex h-dvh items-center justify-center bg-ink-0">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-ink-0">
          VJ
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-500">
          <Loader2 className="h-4 w-4 animate-spin text-gold-400" aria-hidden />
          Securing your workspace...
        </div>
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!mounted || status !== "unauthenticated") return;
    const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
    router.replace(`/auth/signin${next}`);
  }, [mounted, status, pathname, router]);

  if (!mounted || status === "loading") return <Splash />;
  if (status === "unauthenticated") return null;

  return <>{children}</>;
}
