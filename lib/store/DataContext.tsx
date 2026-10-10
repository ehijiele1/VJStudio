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
import { useAuth } from "@/lib/store/AuthContext";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { ensureWorkspace, localWorkspace } from "@/lib/workspace";
import {
  cloudDeleteDoc,
  cloudMergeTopLevel,
  cloudReadCollection,
  cloudReadLeads,
  cloudReadPortfolio,
  cloudReadShareLinks,
  cloudSaveDoc,
  cloudSaveLead,
  cloudSavePortfolio,
  cloudSaveTopLevel,
  readLocalData,
  writeLocalData,
  type PersistedData,
} from "@/lib/data-store";
import { uid } from "@/lib/utils";
import type {
  BrandAsset,
  CampaignMarketing,
  Lead,
  LeadStatus,
  PropertyListing,
  ScheduledPost,
  ShareLink,
  VaultItem,
  VaultSnapshot,
  Workspace,
} from "@/lib/types";

export type DataMode = "cloud" | "local";
export type SyncState = "idle" | "loading" | "synced" | "error";

export interface LeadInput {
  listingTitle: string;
  clientName: string;
  clientPhone: string;
  sourcePlatform: string;
  status: LeadStatus;
  notes?: string;
}

export interface BrandAssetInput extends Omit<BrandAsset, "id" | "workspaceId" | "createdById" | "updatedAt"> {
  id?: string;
}

export interface ScheduledPostInput {
  date: string;
  platform: string;
  caption: string;
}

export interface ShareLinkInput {
  sourceVaultId: string | null;
  itemCode: string | null;
  headline: string;
  snapshot: VaultSnapshot;
}

interface DataContextValue {
  workspace: Workspace | null;
  mode: DataMode;
  ready: boolean;
  syncState: SyncState;
  leads: Lead[];
  portfolio: PropertyListing[];
  vault: VaultItem[];
  brandAssets: BrandAsset[];
  scheduledPosts: ScheduledPost[];
  shareLinks: ShareLink[];
  addLead: (input: LeadInput) => Promise<void>;
  advanceLead: (id: string) => Promise<void>;
  updateLeadStatus: (id: string, status: LeadStatus) => Promise<void>;
  addPortfolioItems: (items: PropertyListing[]) => Promise<void>;
  updatePortfolioItem: (id: string, patch: Partial<PropertyListing>) => Promise<void>;
  removePortfolioItem: (id: string) => Promise<void>;
  saveToVault: (listing: PropertyListing, marketing: CampaignMarketing) => Promise<string | null>;
  deleteVaultItem: (id: string) => Promise<void>;
  upsertBrandAsset: (input: BrandAssetInput) => Promise<void>;
  deleteBrandAsset: (id: string) => Promise<void>;
  addScheduledPost: (input: ScheduledPostInput) => Promise<void>;
  deleteScheduledPost: (id: string) => Promise<void>;
  createShareLink: (input: ShareLinkInput) => Promise<ShareLink>;
  revokeShareLink: (id: string) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

const LEAD_STATUS_FLOW: LeadStatus[] = ["Inquiry", "Viewing", "Negotiation", "Closed", "Lost"];

function DataProviderCore({ children, mode }: { children: ReactNode; mode: DataMode }) {
  const { user } = useAuth();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [ready, setReady] = useState(false);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [portfolio, setPortfolio] = useState<PropertyListing[]>([]);
  const [vault, setVault] = useState<VaultItem[]>([]);
  const [brandAssets, setBrandAssets] = useState<BrandAsset[]>([]);
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);

  const stateRef = useRef<PersistedData>({ leads: [], portfolio: [], vault: [], brandAssets: [], scheduledPosts: [], shareLinks: [] });
  useEffect(() => {
    stateRef.current = { leads, portfolio, vault, brandAssets, scheduledPosts, shareLinks };
  }, [leads, portfolio, vault, brandAssets, scheduledPosts, shareLinks]);

  const persistLocal = useCallback((patch: Partial<PersistedData>) => {
    writeLocalData({ ...stateRef.current, ...patch });
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const currentUser = user;
    async function provision() {
      setSyncState("loading");
      try {
        const ws =
          mode === "cloud"
            ? await ensureWorkspace(currentUser.uid, currentUser.email, currentUser.name)
            : localWorkspace(currentUser);
        const localData = mode === "cloud" ? null : readLocalData(true);
        const [loadedLeads, loadedPortfolio, loadedVault, loadedBrand, loadedPosts, loadedLinks] =
          mode === "cloud"
            ? await Promise.all([
                cloudReadLeads(ws.id),
                cloudReadPortfolio(ws.id),
                cloudReadCollection(ws.id, "vault") as Promise<VaultItem[]>,
                cloudReadCollection(ws.id, "brand-assets") as Promise<BrandAsset[]>,
                cloudReadCollection(ws.id, "scheduled-posts") as Promise<ScheduledPost[]>,
                cloudReadShareLinks(currentUser.uid),
              ])
            : [
                localData!.leads,
                localData!.portfolio,
                localData!.vault,
                localData!.brandAssets,
                localData!.scheduledPosts,
                localData!.shareLinks,
              ];
        if (!active) return;
        setWorkspace(ws);
        setLeads(loadedLeads);
        setPortfolio(loadedPortfolio);
        setVault(loadedVault);
        setBrandAssets(loadedBrand);
        setScheduledPosts(loadedPosts);
        setShareLinks(loadedLinks);
        setReady(true);
        setSyncState("synced");
      } catch {
        if (!active) return;
        setReady(true);
        setSyncState("error");
      }
    }
    provision();
    return () => {
      active = false;
    };
  }, [user, mode]);

  const addLead = useCallback(
    async (input: LeadInput) => {
      if (!workspace || !user) return;
      const now = Date.now();
      const lead: Lead = {
        ...input,
        id: uid(),
        workspaceId: workspace.id,
        createdById: user.uid,
        createdAt: now,
        updatedAt: now,
      };
      const next = [lead, ...stateRef.current.leads];
      setLeads(next);
      if (mode === "local") {
        persistLocal({ leads: next });
      } else {
        await cloudSaveLead(workspace.id, lead);
      }
    },
    [workspace, user, mode, persistLocal],
  );

  const updateLeadStatus = useCallback(
    async (id: string, status: LeadStatus) => {
      if (!workspace) return;
      const now = Date.now();
      const next = stateRef.current.leads.map((l) =>
        l.id === id ? { ...l, status, updatedAt: now } : l,
      );
      setLeads(next);
      if (mode === "local") {
        persistLocal({ leads: next });
      } else {
        const lead = next.find((l) => l.id === id);
        if (lead) await cloudSaveLead(workspace.id, lead);
      }
    },
    [workspace, mode, persistLocal],
  );

  const advanceLead = useCallback(
    async (id: string) => {
      const current = stateRef.current.leads.find((l) => l.id === id);
      if (!current) return;
      const idx = LEAD_STATUS_FLOW.indexOf(current.status);
      const nextStatus = LEAD_STATUS_FLOW[Math.min(idx + 1, LEAD_STATUS_FLOW.length - 1)];
      await updateLeadStatus(id, nextStatus);
    },
    [updateLeadStatus],
  );

  const addPortfolioItems = useCallback(
    async (items: PropertyListing[]) => {
      if (!workspace) return;
      const stamped = items.map((item) => ({ ...item, id: item.id || uid() }));
      const next = [...stamped, ...stateRef.current.portfolio];
      setPortfolio(next);
      if (mode === "local") {
        persistLocal({ portfolio: next });
      } else {
        await cloudSavePortfolio(workspace.id, stamped);
      }
    },
    [workspace, mode, persistLocal],
  );

  const updatePortfolioItem = useCallback(
    async (id: string, patch: Partial<PropertyListing>) => {
      if (!workspace) return;
      const next = stateRef.current.portfolio.map((l) =>
        l.id === id ? { ...l, ...patch } : l,
      );
      setPortfolio(next);
      if (mode === "local") {
        persistLocal({ portfolio: next });
      } else {
        const item = next.find((l) => l.id === id);
        if (item) await cloudSavePortfolio(workspace.id, [item]);
      }
    },
    [workspace, mode, persistLocal],
  );

  const removePortfolioItem = useCallback(
    async (id: string) => {
      if (!workspace) return;
      const next = stateRef.current.portfolio.filter((l) => l.id !== id);
      setPortfolio(next);
      if (mode === "local") {
        persistLocal({ portfolio: next });
      } else {
        await cloudDeleteDoc(workspace.id, "portfolio", id);
      }
    },
    [workspace, mode, persistLocal],
  );

  const saveToVault = useCallback(
    async (listing: PropertyListing, marketing: CampaignMarketing) => {
      if (!workspace || !user) return null;
      const snapshot: VaultSnapshot = { listing, marketing };
      const now = Date.now();
      const existing =
        stateRef.current.vault.find(
          (v) => v.itemCode && listing.itemCode && v.itemCode === listing.itemCode,
        ) ?? stateRef.current.vault.find((v) => v.sourceCampaignId === listing.id);

      let item: VaultItem;
      if (existing) {
        const version = existing.version + 1;
        item = {
          ...existing,
          headline: listing.headline,
          itemCode: listing.itemCode ?? existing.itemCode,
          version,
          snapshot,
          versions: [
            ...existing.versions,
            { version, snapshot, savedBy: user.uid, savedAt: now },
          ].slice(-20),
          processedAt: now,
        };
      } else {
        item = {
          id: uid(),
          workspaceId: workspace.id,
          sourceCampaignId: listing.id,
          itemCode: listing.itemCode ?? null,
          headline: listing.headline,
          version: 1,
          snapshot,
          versions: [{ version: 1, snapshot, savedBy: user.uid, savedAt: now }],
          processedAt: now,
          createdById: user.uid,
        };
      }

      const next = existing
        ? stateRef.current.vault.map((v) => (v.id === item.id ? item : v))
        : [item, ...stateRef.current.vault];
      setVault(next);
      if (mode === "local") {
        persistLocal({ vault: next });
      } else {
        await cloudSaveDoc(workspace.id, "vault", item.id, item as unknown as Record<string, unknown>);
      }
      return item.id;
    },
    [workspace, user, mode, persistLocal],
  );

  const deleteVaultItem = useCallback(
    async (id: string) => {
      if (!workspace) return;
      const next = stateRef.current.vault.filter((v) => v.id !== id);
      setVault(next);
      if (mode === "local") {
        persistLocal({ vault: next });
      } else {
        await cloudDeleteDoc(workspace.id, "vault", id);
      }
    },
    [workspace, mode, persistLocal],
  );

  const upsertBrandAsset = useCallback(
    async (input: BrandAssetInput) => {
      if (!workspace || !user) return;
      const now = Date.now();
      const existing = input.id
        ? stateRef.current.brandAssets.find((b) => b.id === input.id)
        : undefined;
      let asset: BrandAsset;
      if (existing) {
        asset = { ...existing, ...input, updatedAt: now };
        const next = stateRef.current.brandAssets.map((b) => (b.id === asset.id ? asset : b));
        setBrandAssets(next);
        if (mode === "local") {
          persistLocal({ brandAssets: next });
        } else {
          await cloudSaveDoc(workspace.id, "brand-assets", asset.id, { ...asset });
        }
      } else {
        asset = {
          id: uid(),
          workspaceId: workspace.id,
          createdById: user.uid,
          updatedAt: now,
          ...input,
        } as BrandAsset;
        const next = [asset, ...stateRef.current.brandAssets];
        setBrandAssets(next);
        if (mode === "local") {
          persistLocal({ brandAssets: next });
        } else {
          await cloudSaveDoc(workspace.id, "brand-assets", asset.id, { ...asset });
        }
      }
    },
    [workspace, user, mode, persistLocal],
  );

  const deleteBrandAsset = useCallback(
    async (id: string) => {
      if (!workspace) return;
      const next = stateRef.current.brandAssets.filter((b) => b.id !== id);
      setBrandAssets(next);
      if (mode === "local") {
        persistLocal({ brandAssets: next });
      } else {
        await cloudDeleteDoc(workspace.id, "brand-assets", id);
      }
    },
    [workspace, mode, persistLocal],
  );

  const addScheduledPost = useCallback(
    async (input: ScheduledPostInput) => {
      if (!workspace || !user) return;
      const post: ScheduledPost = {
        ...input,
        id: uid(),
        workspaceId: workspace.id,
        createdById: user.uid,
        createdAt: Date.now(),
      };
      const next = [post, ...stateRef.current.scheduledPosts];
      setScheduledPosts(next);
      if (mode === "local") {
        persistLocal({ scheduledPosts: next });
      } else {
        await cloudSaveDoc(workspace.id, "scheduled-posts", post.id, { ...post });
      }
    },
    [workspace, user, mode, persistLocal],
  );

  const deleteScheduledPost = useCallback(
    async (id: string) => {
      if (!workspace) return;
      const next = stateRef.current.scheduledPosts.filter((p) => p.id !== id);
      setScheduledPosts(next);
      if (mode === "local") {
        persistLocal({ scheduledPosts: next });
      } else {
        await cloudDeleteDoc(workspace.id, "scheduled-posts", id);
      }
    },
    [workspace, mode, persistLocal],
  );

  const createShareLink = useCallback(
    async (input: ShareLinkInput) => {
      if (!workspace || !user) throw new Error("Not authenticated");
      const now = Date.now();
      const link: ShareLink = {
        id: uid(),
        workspaceId: workspace.id,
        sourceVaultId: input.sourceVaultId,
        itemCode: input.itemCode,
        headline: input.headline,
        token: `${uid()}${uid()}`.replace(/-/g, ""),
        createdById: user.uid,
        createdAt: now,
        expiresAt: now + 7 * 24 * 60 * 60 * 1000,
        status: "active",
      };
      const next = [link, ...stateRef.current.shareLinks];
      setShareLinks(next);
      if (mode === "local") {
        persistLocal({ shareLinks: next });
        try {
          window.localStorage.setItem(
            `vanniejay_share_${link.id}`,
            JSON.stringify({
              headline: link.headline,
              itemCode: link.itemCode,
              snapshot: input.snapshot,
              createdAt: now,
              expiresAt: link.expiresAt,
            }),
          );
        } catch {
          /* snapshot too large for storage — link will resolve via cloud only */
        }
      } else {
        await cloudSaveTopLevel("share-links", link.id, {
          ...link,
          snapshot: input.snapshot,
        });
      }
      return link;
    },
    [workspace, user, mode, persistLocal],
  );

  const revokeShareLink = useCallback(
    async (id: string) => {
      if (!workspace) return;
      const next = stateRef.current.shareLinks.map((l) =>
        l.id === id ? { ...l, status: "revoked" as const } : l,
      );
      setShareLinks(next);
      if (mode === "local") {
        persistLocal({ shareLinks: next });
      } else {
        await cloudMergeTopLevel("share-links", id, { status: "revoked" });
      }
    },
    [workspace, mode, persistLocal],
  );

  const value = useMemo(
    () => ({
      workspace,
      mode,
      ready,
      syncState,
      leads,
      portfolio,
      vault,
      brandAssets,
      scheduledPosts,
      shareLinks,
      addLead,
      advanceLead,
      updateLeadStatus,
      addPortfolioItems,
      updatePortfolioItem,
      removePortfolioItem,
      saveToVault,
      deleteVaultItem,
      upsertBrandAsset,
      deleteBrandAsset,
      addScheduledPost,
      deleteScheduledPost,
      createShareLink,
      revokeShareLink,
    }),
    [
      workspace,
      mode,
      ready,
      syncState,
      leads,
      portfolio,
      vault,
      brandAssets,
      scheduledPosts,
      shareLinks,
      addLead,
      advanceLead,
      updateLeadStatus,
      addPortfolioItems,
      updatePortfolioItem,
      removePortfolioItem,
      saveToVault,
      deleteVaultItem,
      upsertBrandAsset,
      deleteBrandAsset,
      addScheduledPost,
      deleteScheduledPost,
      createShareLink,
      revokeShareLink,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, mode: authMode } = useAuth();
  const mode: DataMode = authMode === "firebase" && isFirebaseConfigured() ? "cloud" : "local";
  return (
    <DataProviderCore key={user?.uid ?? "anonymous"} mode={mode}>
      {children}
    </DataProviderCore>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}

export { LEAD_STATUS_FLOW };
