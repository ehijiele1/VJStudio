import type { Metadata } from "next";
import { Suspense } from "react";
import { ShareView } from "@/components/share/ShareView";

export const metadata: Metadata = {
  title: "Campaign Review",
  robots: { index: false, follow: false },
};

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={null}>
      <ShareView id={id} />
    </Suspense>
  );
}
