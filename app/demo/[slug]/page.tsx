import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePage } from "@/components/InvitePage";
import { demoInvitations } from "@/lib/invitation-data";

export const metadata: Metadata = {
  title: "Demo invito digitale",
  description: "Scopri come gli ospiti ricevono e aprono un invito digitale PelliniDigital.",
  robots: { index: false, follow: false }
};

export function generateStaticParams() {
  return demoInvitations.map(({ slug }) => ({ slug }));
}

export default function Page({ params }: { params: { slug: string } }) {
  const demo = demoInvitations.find(({ slug }) => slug === params.slug);
  if (!demo) notFound();

  const invitation = {
    ...demo,
    whatsapp: "",
    opening: demo.id === "demo" ? "envelope" as const : demo.opening
  };

  return <InvitePage slug={demo.slug} published={{ invitation, plan: "premium" }} />;
}
