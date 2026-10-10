import { getDb } from "@/lib/firebase/client";
import {
  collection,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  doc,
  serverTimestamp,
  type Firestore,
} from "firebase/firestore";

export interface Repository<T> {
  create(workspaceId: string, data: Omit<T, "id">, createdById: string): Promise<string>;
  get(workspaceId: string, id: string): Promise<T | null>;
  list(workspaceId: string): Promise<T[]>;
  update(workspaceId: string, id: string, patch: Partial<T>): Promise<void>;
  remove(workspaceId: string, id: string): Promise<void>;
}

function scope(db: Firestore, workspaceId: string, sub: string) {
  return collection(db, "workspaces", workspaceId, sub);
}

export function createRepository<T extends { id: string }>(subcollection: string): Repository<T> {
  return {
    async create(workspaceId, data, createdById) {
      const ref = await addDoc(scope(getDb(), workspaceId, subcollection), {
        ...data,
        workspaceId,
        createdById,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    },
    async get(workspaceId, id) {
      const snap = await getDoc(doc(getDb(), "workspaces", workspaceId, subcollection, id));
      if (!snap.exists()) return null;
      return { id: snap.id, ...snap.data() } as unknown as T;
    },
    async list(workspaceId) {
      const q = query(scope(getDb(), workspaceId, subcollection), orderBy("updatedAt", "desc"));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as T);
    },
    async update(workspaceId, id, patch) {
      await updateDoc(doc(getDb(), "workspaces", workspaceId, subcollection, id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    },
    async remove(workspaceId, id) {
      await deleteDoc(doc(getDb(), "workspaces", workspaceId, subcollection, id));
    },
  };
}

export const campaignsRepository = createRepository<import("@/lib/types").Campaign>("campaigns");
export const leadsRepository = createRepository<import("@/lib/types").Lead>("leads");
export const vaultRepository = createRepository<import("@/lib/types").VaultItem>("vault");

export async function listLeadsByStatus(workspaceId: string, status: string) {
  const q = query(
    scope(getDb(), workspaceId, "leads"),
    where("status", "==", status),
    orderBy("updatedAt", "desc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as import("@/lib/types").Lead);
}

export async function saveDoc(path: string, data: Record<string, unknown>) {
  const ref = doc(getDb(), path);
  await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
}
