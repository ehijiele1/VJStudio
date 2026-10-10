import { getDb } from "@/lib/firebase/client";
import { collection, deleteDoc, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import type {
  BrandAsset,
  Lead,
  PropertyListing,
  ScheduledPost,
  ShareLink,
  VaultItem,
} from "@/lib/types";

export interface PersistedData {
  leads: Lead[];
  portfolio: PropertyListing[];
  vault: VaultItem[];
  brandAssets: BrandAsset[];
  scheduledPosts: ScheduledPost[];
  shareLinks: ShareLink[];
}

const LOCAL_KEY = "vanniejay_data";

const SEED: PersistedData = {
  leads: [
    {
      id: "seed-lead-1",
      workspaceId: "local",
      listingTitle: "Luxury 4-Bed Duplex, Lekki",
      clientName: "Chinedu Okafor",
      clientPhone: "+234 801 234 5678",
      sourcePlatform: "WhatsApp",
      status: "Inquiry",
      createdById: "demo",
      createdAt: 0,
      updatedAt: 0,
    },
    {
      id: "seed-lead-2",
      workspaceId: "local",
      listingTitle: "3-Bed Terrace, Ibeju-Lekki",
      clientName: "Amina Yusuf",
      clientPhone: "+234 802 987 6543",
      sourcePlatform: "Instagram",
      status: "Viewing",
      createdById: "demo",
      createdAt: 0,
      updatedAt: 0,
    },
  ],
  portfolio: [
    {
      id: "seed-portfolio-1",
      headline: "Luxury 4-Bedroom Duplex, Lekki Phase 1",
      price: "₦185,000,000",
      location: "Lekki Phase 1, Lagos",
      propertyType: "Duplex",
      bedrooms: "4 Bedrooms Detached",
      itemCode: "VJ-LK-001",
      developerCredit: "Pertinence Group",
      description:
        "Brand-new luxury duplex with premium finishes, ensuite rooms, and a private courtyard.",
      photos: [],
      showPrice: true,
      tone: "Premium & Aspirational",
      targetPlatform: "All Platforms",
    },
  ],
  vault: [],
  brandAssets: [],
  scheduledPosts: [],
  shareLinks: [],
};

function emptyData(): PersistedData {
  return { leads: [], portfolio: [], vault: [], brandAssets: [], scheduledPosts: [], shareLinks: [] };
}

export function readLocalData(seedIfMissing = false): PersistedData {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) {
      if (seedIfMissing) {
        writeLocalData(SEED);
        return SEED;
      }
      return emptyData();
    }
    const parsed = JSON.parse(raw);
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      portfolio: Array.isArray(parsed.portfolio) ? parsed.portfolio : [],
      vault: Array.isArray(parsed.vault) ? parsed.vault : [],
      brandAssets: Array.isArray(parsed.brandAssets) ? parsed.brandAssets : [],
      scheduledPosts: Array.isArray(parsed.scheduledPosts) ? parsed.scheduledPosts : [],
      shareLinks: Array.isArray(parsed.shareLinks) ? parsed.shareLinks : [],
    };
  } catch {
    return emptyData();
  }
}

export function writeLocalData(data: PersistedData): void {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  } catch {
    /* quota exceeded — keep in-memory copy */
  }
}

async function readCollection(wsId: string, name: string): Promise<unknown[]> {
  const snap = await getDocs(collection(getDb(), "workspaces", wsId, name));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function cloudReadCollection(wsId: string, name: string): Promise<unknown[]> {
  return readCollection(wsId, name);
}

export async function cloudSaveDoc(
  wsId: string,
  name: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  await setDoc(doc(getDb(), "workspaces", wsId, name, id), data);
}

export async function cloudDeleteDoc(wsId: string, name: string, id: string): Promise<void> {
  await deleteDoc(doc(getDb(), "workspaces", wsId, name, id));
}

export async function cloudReadLeads(wsId: string): Promise<Lead[]> {
  return (await readCollection(wsId, "leads")) as unknown as Lead[];
}

export async function cloudReadPortfolio(wsId: string): Promise<PropertyListing[]> {
  return (await readCollection(wsId, "portfolio")) as unknown as PropertyListing[];
}

export async function cloudSaveLead(wsId: string, lead: Lead): Promise<void> {
  const { id, ...data } = lead;
  await setDoc(doc(getDb(), "workspaces", wsId, "leads", id), data);
}

export async function cloudDeleteLead(wsId: string, leadId: string): Promise<void> {
  await deleteDoc(doc(getDb(), "workspaces", wsId, "leads", leadId));
}

export async function cloudSavePortfolio(
  wsId: string,
  items: PropertyListing[],
): Promise<void> {
  const db = getDb();
  await Promise.all(
    items.map((item) => {
      const { id, ...data } = item;
      return setDoc(doc(db, "workspaces", wsId, "portfolio", id), data);
    }),
  );
}

export async function cloudDeletePortfolioItem(
  wsId: string,
  itemId: string,
): Promise<void> {
  await deleteDoc(doc(getDb(), "workspaces", wsId, "portfolio", itemId));
}

export async function cloudSaveCampaignDraft(
  wsId: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  await setDoc(doc(getDb(), "workspaces", wsId, "campaigns", id), data);
}

export async function cloudSaveTopLevel(
  name: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  await setDoc(doc(getDb(), name, id), data);
}

export async function cloudMergeTopLevel(
  name: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  await setDoc(doc(getDb(), name, id), data, { merge: true });
}

export async function cloudReadShareLinks(uid: string): Promise<ShareLink[]> {
  const q = query(collection(getDb(), "share-links"), where("createdById", "==", uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as ShareLink);
}
