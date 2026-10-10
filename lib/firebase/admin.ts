import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

/**
 * Server-side Firebase Admin. Must never be imported from client code.
 * Confidentiality: private key lives only in server environment.
 */
export function getAdminApp() {
  if (getApps().length > 0) return getApps()[0];

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Firebase Admin credentials missing");
  }

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    }),
    projectId,
  });
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}

export async function verifyIdToken(token: string) {
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth(getAdminApp()).verifyIdToken(token);
}
