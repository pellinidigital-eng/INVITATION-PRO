import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePage } from "@/components/InvitePage";
import { birthdayArt, birthdayDemoSlugs, birthdayThemes, footballPalettes, isBirthdayTheme, type FootballPalette } from "@/lib/birthday-themes";
import { demoInvitations, type Invitation } from "@/lib/invitation-data";

export const metadata: Metadata = {
  title: "Demo invito digitale",
  description: "Scopri come gli ospiti ricevono e aprono un invito digitale PelliniDigital.",
  robots: { index: false, follow: false }
};

const photoDemo = "mario-giulia-foto";

export function generateStaticParams() {
  return [...demoInvitations.map(({ slug }) => ({ slug })), { slug: photoDemo }, {slug:"compleanni"}, ...birthdayDemoSlugs().map(slug=>({slug}))];
}

export default function Page({ params }: { params: { slug: string } }) {
  if (params.slug === "compleanni") return <BirthdayDemos />;
  if (birthdayDemoSlugs().includes(params.slug)) {
    const [, theme, palette] = params.slug.split("-");
    const demo = demoInvitations.find(invitation=>invitation.eventType === "compleanno");
    if (!demo || !isBirthdayTheme(theme)) notFound();
    const birthdayAge = theme === "diciotto" ? "18" : theme === "adulti" ? "50" : theme === "elegante" ? "40" : "8";
    const invitation: Invitation = {...demo, slug:params.slug, birthdayTheme:theme, footballPalette:palette as FootballPalette | undefined,
      birthdayAge, names:"Sofia", date:"2027-07-12", time:"18:30", place:"Sala delle feste, Roma", dressCode:"Un dettaglio in tema",
      description:birthdayThemes[theme].caption, font:"Coordinato all’evento", opening:"balloon", images:[], whatsapp:""};
    return <InvitePage slug={params.slug} published={{invitation,plan:"premium"}} />;
  }
  const withPhotos = params.slug === photoDemo;
  const demo = demoInvitations.find(({ slug }) => slug === (withPhotos ? "mario-giulia" : params.slug));
  if (!demo) notFound();

  const invitation = {
    ...demo,
    slug: params.slug,
    font: "Coordinato all’evento",
    images: withPhotos ? ["/demo/villa-garden.webp", "/demo/villa-detail.webp"] : [],
    whatsapp: ""
  };

  return <InvitePage slug={invitation.slug} published={{ invitation, plan: "premium" }} />;
}

function BirthdayDemos() {
  return <main className="mx-auto max-w-6xl px-4 py-8">
    <h1 className="font-editorial text-5xl">Compleanni Invitation PRO</h1>
    <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Object.entries(birthdayThemes).map(([id,theme]) => <a key={id} href={`/demo/compleanno-${id}`} className="block overflow-hidden rounded-xl border border-black/15 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-700">
        <img src={birthdayArt(theme)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
        <span className="block min-h-11 p-2 text-sm font-semibold">{theme.label}</span>
      </a>)}
    </div>
    <h2 className="mt-8 font-editorial text-3xl">Palette calcio</h2>
    <ul className="mt-3 flex flex-wrap gap-2">
      {Object.entries(footballPalettes).filter(([id])=>id !== "custom").map(([id,palette]) => <li key={id}><a href={`/demo/compleanno-calcio-${id}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/20 px-3 text-sm font-semibold"><span className="h-4 w-4 rounded-full" aria-hidden="true" style={{background:`linear-gradient(90deg,${palette.primary} 50%,${palette.secondary} 50%)`}} />{palette.label}</a></li>)}
    </ul>
  </main>;
}
