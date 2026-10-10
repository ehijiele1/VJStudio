import { getDb } from "@/lib/firebase/client";
import { collection, doc, getDoc, getDocs, setDoc, serverTimestamp } from "firebase/firestore";
import type { AuthUser } from "@/lib/store/AuthContext";
import type { Workspace, WorkspaceMember } from "@/lib/types";
import { uid } from "@/lib/utils";

export function localWorkspace(user: AuthUser): Workspace {
  const now = Date.now();
  return {
    id: "local",
    name: `${user.name ?? user.email} Studio`,
    ownerId: user.uid,
    businessName: "",
    members: [{ userId: user.uid, type: "owner", joinedAt: now }],
    createdAt: now,
    updatedAt: now,
    isActive: true,
  };
}

export async function getWorkspace(workspaceId: string): Promise<Workspace | null> {
  const db = getDb();
  const wsSnap = await getDoc(doc(db, "workspaces", workspaceId));
  if (!wsSnap.exists()) return null;
  const membersSnap = await getDocs(collection(db, "workspaces", workspaceId, "members"));
  const members = membersSnap.docs.map(
    (d) => ({ ...d.data() }) as unknown as WorkspaceMember,
  );
  return { id: workspaceId, ...wsSnap.data(), members } as Workspace;
}

export async function ensureWorkspace(
  userId: string,
  email: string,
  name: string | null,
): Promise<Workspace> {
  const db = getDb();
  const userRef = doc(db, "users", userId);
  const userSnap = await getDoc(userRef);
  const existingId = userSnap.exists()
    ? (userSnap.data().workspaceId as string | undefined)
    : undefined;
  if (existingId) {
    const existing = await getWorkspace(existingId);
    if (existing) return existing;
  }

  const workspaceId = uid();
  const now = Date.now();
  const displayName = name ?? email;

  await setDoc(doc(db, "workspaces", workspaceId), {
    name: `${displayName} Studio`,
    ownerId: userId,
    businessName: "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    isActive: true,
  });
  await setDoc(doc(db, "workspaces", workspaceId, "members", userId), {
    userId,
    type: "owner",
    joinedAt: serverTimestamp(),
  });
  await setDoc(userRef, { workspaceId }, { merge: true });

  return {
    id: workspaceId,
    name: `${displayName} Studio`,
    ownerId: userId,
    businessName: "",
    members: [{ userId, type: "owner", joinedAt: now }],
    createdAt: now,
    updatedAt: now,
    isActive: true,
  };
}
