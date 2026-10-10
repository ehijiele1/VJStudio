"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { CampaignProvider } from "@/lib/store/CampaignStore";
import { getTab, type TabId } from "@/lib/navigation";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { ShortcutsLayer } from "@/components/modules/ShortcutsModal";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Skeleton } from "@/components/ui/Skeleton";

const PropertyInputModule = dynamic(() => import("@/components/modules/ModulePropertyInput"), {
  loading: () => <ModuleSkeleton />,
});
const PictureModule = dynamic(() => import("@/components/modules/ModulePictureGenerator"), {
  loading: () => <ModuleSkeleton />,
});
const VideoModule = dynamic(() => import("@/components/modules/ModuleVideoGenerator"), {
  loading: () => <ModuleSkeleton />,
});
const CaptionModule = dynamic(() => import("@/components/modules/ModuleCaptionSuite"), {
  loading: () => <ModuleSkeleton />,
});
const CalendarModule = dynamic(() => import("@/components/modules/ModuleContentCalendar"), {
  loading: () => <ModuleSkeleton />,
});
const AnalyticsModule = dynamic(() => import("@/components/modules/ModuleAnalytics"), {
  loading: () => <ModuleSkeleton />,
});
const VaultModule = dynamic(() => import("@/components/modules/ModuleVault"), {
  loading: () => <ModuleSkeleton />,
});

function ModuleSkeleton() {
  return (
    <div className="grid gap-4 p-6">
      <Skeleton className="h-32" />
      <Skeleton className="h-48" />
      <Skeleton className="h-32" />
    </div>
  );
}

export default function Home() {
  const [active, setActive] = useState<TabId>("property");
  const tab = getTab(active);

  return (
    <RequireAuth>
      <CampaignProvider>
        <div className="flex h-dvh overflow-hidden bg-ink-0">
          <Sidebar active={active} onChange={setActive} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Header tab={tab} />
            <main className="min-h-0 flex-1 overflow-y-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="min-h-full"
                >
                  {active === "property" && <PropertyInputModule />}
                  {active === "pictures" && <PictureModule />}
                  {active === "videos" && <VideoModule />}
                  {active === "captions" && <CaptionModule />}
                  {active === "calendar" && <CalendarModule />}
                  {active === "analytics" && <AnalyticsModule />}
                  {active === "vault" && <VaultModule onNavigate={setActive} />}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
      </CampaignProvider>
      <ShortcutsLayer onNavigate={setActive} />
    </RequireAuth>
  );
}
