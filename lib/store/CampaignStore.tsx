"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PropertyListing, PlatformCaptions, StoryboardScene, CampaignMarketing } from "@/lib/types";
import { useData } from "@/lib/store/DataContext";
import { cloudSaveCampaignDraft } from "@/lib/data-store";
import { uid } from "@/lib/utils";

export const STORAGE_KEY = "vanniejay_listing";

export type SaveStatus = "idle" | "saving" | "saved";

export type { CampaignMarketing };

interface PersistedCampaign {
  listing: PropertyListing;
  marketing: CampaignMarketing;
}

interface CampaignStoreValue {
  listing: PropertyListing;
  marketing: CampaignMarketing;
  updateListing: (patch: Partial<PropertyListing>) => void;
  setPhotos: (photos: string[]) => void;
  setCaptions: (captions: PlatformCaptions) => void;
  setHashtags: (hashtags: string[]) => void;
  setStoryboardScenes: (scenes: StoryboardScene[]) => void;
  clearMarketing: () => void;
  saveStatus: SaveStatus;
  lastSavedAt: number | null;
  resetListing: () => void;
}

const CampaignContext = createContext<CampaignStoreValue | null>(null);

function defaultListing(): PropertyListing {
  return {
    id: uid(),
    headline: "",
    price: null,
    location: null,
    propertyType: "Duplex",
    bedrooms: null,
    itemCode: null,
    developerCredit: "",
    description: "",
    photos: [],
    showPrice: true,
    tone: "Premium & Aspirational",
    targetPlatform: "All Platforms",
  };
}

function emptyMarketing(): CampaignMarketing {
  return { captions: null, hashtags: [], storyboardScenes: [] };
}

function loadPersisted(): PersistedCampaign {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { listing: defaultListing(), marketing: emptyMarketing() };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "listing" in parsed) {
      return {
        listing: { ...defaultListing(), ...parsed.listing },
        marketing: { ...emptyMarketing(), ...parsed.marketing },
      };
    }
    return { listing: { ...defaultListing(), ...parsed }, marketing: emptyMarketing() };
  } catch {
    return { listing: defaultListing(), marketing: emptyMarketing() };
  }
}

export function CampaignProvider({ children }: { children: ReactNode }) {
  const { workspace, mode } = useData();
  const [persisted] = useState<PersistedCampaign>(() => {
    if (typeof window === "undefined") {
      return { listing: defaultListing(), marketing: emptyMarketing() };
    }
    return loadPersisted();
  });
  const [listing, setListing] = useState<PropertyListing>(persisted.listing);
  const [marketing, setMarketing] = useState<CampaignMarketing>(persisted.marketing);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback(
    (next: PersistedCampaign) => {
      setSaveStatus("saving");
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* quota exceeded — ignore, still valid in-memory */
        }
        if (mode === "cloud" && workspace) {
          cloudSaveCampaignDraft(workspace.id, next.listing.id, {
            ...next.listing,
            marketing: next.marketing,
          }).catch(() => {
            /* transient cloud write failure — local copy remains */
          });
        }
        setSaveStatus("saved");
        setLastSavedAt(Date.now());
        setTimeout(() => setSaveStatus("idle"), 1800);
      }, 600);
    },
    [mode, workspace],
  );

  const updateListing = useCallback(
    (patch: Partial<PropertyListing>) => {
      setListing((prev) => {
        const next = { ...prev, ...patch };
        persist({ listing: next, marketing });
        return next;
      });
    },
    [persist, marketing],
  );

  const setPhotos = useCallback(
    (photos: string[]) => {
      setListing((prev) => {
        const next = { ...prev, photos };
        persist({ listing: next, marketing });
        return next;
      });
    },
    [persist, marketing],
  );

  const setCaptions = useCallback(
    (captions: PlatformCaptions) => {
      setMarketing((prev) => {
        const next = { ...prev, captions };
        persist({ listing, marketing: next });
        return next;
      });
    },
    [persist, listing],
  );

  const setHashtags = useCallback(
    (hashtags: string[]) => {
      setMarketing((prev) => {
        const next = { ...prev, hashtags };
        persist({ listing, marketing: next });
        return next;
      });
    },
    [persist, listing],
  );

  const setStoryboardScenes = useCallback(
    (scenes: StoryboardScene[]) => {
      setMarketing((prev) => {
        const next = { ...prev, storyboardScenes: scenes };
        persist({ listing, marketing: next });
        return next;
      });
    },
    [persist, listing],
  );

  const clearMarketing = useCallback(() => {
    setMarketing(() => {
      const next = emptyMarketing();
      persist({ listing, marketing: next });
      return next;
    });
  }, [persist, listing]);

  const resetListing = useCallback(() => {
    const fresh = defaultListing();
    const next = { listing: fresh, marketing: emptyMarketing() };
    setListing(fresh);
    setMarketing(next.marketing);
    persist(next);
  }, [persist]);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  const value = useMemo(
    () => ({
      listing,
      marketing,
      updateListing,
      setPhotos,
      setCaptions,
      setHashtags,
      setStoryboardScenes,
      clearMarketing,
      saveStatus,
      lastSavedAt,
      resetListing,
    }),
    [
      listing,
      marketing,
      updateListing,
      setPhotos,
      setCaptions,
      setHashtags,
      setStoryboardScenes,
      clearMarketing,
      saveStatus,
      lastSavedAt,
      resetListing,
    ],
  );

  return <CampaignContext.Provider value={value}>{children}</CampaignContext.Provider>;
}

export function useCampaign(): CampaignStoreValue {
  const ctx = useContext(CampaignContext);
  if (!ctx) throw new Error("useCampaign must be used within CampaignProvider");
  return ctx;
}
