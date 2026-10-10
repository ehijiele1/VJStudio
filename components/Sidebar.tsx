"use client";

import { motion } from "motion/react";
import { TABS, type TabId } from "@/lib/navigation";
import { useAuth } from "@/lib/store/AuthContext";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface SidebarProps {
  active: TabId;
  onChange: (tab: TabId) => void;
}

export function Sidebar({ active, onChange }: SidebarProps) {
  const { user, signOut } = useAuth();
  const { toast } = useToast();

  const initials = (user?.name ?? user?.email ?? "VJ").slice(0, 2).toUpperCase();

  async function handleSignOut() {
    try {
      await signOut();
      toast("info", "Signed out", "See you soon.");
    } catch (err) {
      toast("error", "Sign out failed", err instanceof Error ? err.message : undefined);
    }
  }

  return (
    <nav
      className="flex h-full w-[76px] flex-col items-center border-r border-ink-200 bg-ink-0 py-4"
      aria-label="Primary navigation"
    >
      <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-sm font-bold text-ink-0">
        VJ
      </div>
      <ul className="flex flex-col items-center gap-1.5">
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          const Icon = tab.icon;
          return (
            <li key={tab.id} className="relative">
              {isActive && (
                <motion.span
                  layoutId="sidebar-active"
                  className="absolute inset-0 rounded-xl bg-ink-100 border border-ink-200"
                  transition={{ type: "spring", stiffness: 400, damping: 32 }}
                />
              )}
              <button
                onClick={() => onChange(tab.id)}
                className={cn(
                  "btn-press focus-ring relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-200",
                  isActive ? "text-gold-400" : "text-ink-500 hover:bg-ink-50 hover:text-ink-700",
                )}
                aria-label={tab.label}
                aria-current={isActive ? "page" : undefined}
                title={tab.label}
              >
                <Icon className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto">
        <button
          onClick={handleSignOut}
          className="btn-press focus-ring flex h-10 w-10 items-center justify-center rounded-xl border border-ink-200 bg-ink-100 text-[11px] font-semibold text-ink-600 transition-colors duration-200 hover:border-danger-600/40 hover:text-danger-500"
          aria-label="Sign out"
          title={user?.email ?? "Sign out"}
        >
          {initials}
        </button>
      </div>
    </nav>
  );
}

