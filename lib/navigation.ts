import {
  Building2,
  Image,
  Clapperboard,
  MessageSquareText,
  CalendarDays,
  BarChart3,
  Archive,
  type LucideIcon,
} from "lucide-react";

export type TabId = "property" | "pictures" | "videos" | "captions" | "calendar" | "analytics" | "vault";

export interface TabDefinition {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  description: string;
}

export const TABS: TabDefinition[] = [
  { id: "property", label: "Property Input", shortLabel: "Property", icon: Building2, description: "eFlier extraction & portfolio editor" },
  { id: "pictures", label: "Picture Studio", shortLabel: "Pictures", icon: Image, description: "Branded canvas overlays" },
  { id: "videos", label: "Reel Studio", shortLabel: "Videos", icon: Clapperboard, description: "Animated video reels" },
  { id: "captions", label: "Caption Suite", shortLabel: "Captions", icon: MessageSquareText, description: "Multi-platform AI captions" },
  { id: "calendar", label: "Content Calendar", shortLabel: "Calendar", icon: CalendarDays, description: "Scheduling & publishing" },
  { id: "analytics", label: "Analytics", shortLabel: "Analytics", icon: BarChart3, description: "Campaign performance & leads" },
  { id: "vault", label: "eFlier Vault", shortLabel: "Vault", icon: Archive, description: "Archived campaigns & version history" },
];

export function getTab(id: TabId): TabDefinition {
  return TABS.find((t) => t.id === id) ?? TABS[0];
}
