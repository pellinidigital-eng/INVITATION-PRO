import type { Metadata } from "next";
import { InvitePage } from "@/components/InvitePage";

export const metadata: Metadata = {
  robots: { index: false, follow: false }
};

export default function Page({ params }: { params: { slug: string } }) {
  return <InvitePage slug={params.slug} />;
}

