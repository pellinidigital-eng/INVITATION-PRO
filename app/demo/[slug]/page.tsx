import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitePage } from "@/components/InvitePage";
import { birthdayArt, birthdayDemoSlugs, birthdayThemes, footballPalettes, isBirthdayTheme, type FootballPalette } from "@/lib/birthday-themes";
import { birthdayVariants, birthdayVariantArtwork, type BirthdayVariantId } from "@/lib/birthday-variants";
import { demoInvitations, type Invitation } from "@/lib/invitation-data";

export const metadata: Metadata = {
  title: "Demo invito digitale",
  description: "Scopri come gli ospiti ricevono e aprono un invito digitale PelliniDigital.",
  robots: { index: false, follow: false }
};

const photoDemo = "mario-giulia-foto";
const variantRoutes = Object.entries(birthdayVariants).map(([id,variant]) => ({
  id: id as BirthdayVariantId, variant,
  slug: "club" in variant ? `compleanno-calcio-${variant.club}` : `compleanno-variante-${id}`
}));

export function generateStaticParams() {
  return [...demoInvitations.map(({ slug }) => ({ slug })), { slug: photoDemo }, {slug:"compleanni"}, ...birthdayDemoSlugs().map(slug=>({slug})), {slug:"varianti-compleanno"}, {slug:"conferme-rsvp"},
    ...variantRoutes.filter(({variant})=> !("club" in variant)).map(({slug})=>({slug}))];
}

export default function Page({ params }: { params: { slug: string } }) {
  if (params.slug === "conferme-rsvp") return <RsvpDemos />;
  if (params.slug === "compleanni") return <BirthdayDemos />;
  if (params.slug === "varianti-compleanno") return <VariantDemos />;
  const variant = variantRoutes.find(entry=>entry.slug === params.slug);
  if (variant || birthdayDemoSlugs().includes(params.slug)) {
    const [, baseTheme, palette] = params.slug.split("-");
    const theme = variant?.variant.family ?? baseTheme;
    const demo = demoInvitations.find(invitation=>invitation.eventType === "compleanno");
    if (!demo || !isBirthdayTheme(theme)) notFound();
    const birthdayAge = theme === "diciotto" ? "18" : theme === "adulti" ? "50" : theme === "elegante" ? "40" : "8";
    const invitation: Invitation = {...demo, slug:params.slug, birthdayTheme:theme, birthdayVariant:variant?.id, footballPalette:theme === "calcio" ? palette as FootballPalette | undefined : undefined,
      birthdayAge, names:"Sofia", date:"2027-07-12", time:"18:30", place:"Sala delle feste, Roma", dressCode:"Un dettaglio in tema",
      description:"", font:"Coordinato all’evento", opening:"balloon", images:[], whatsapp:""};
    return <InvitePage slug={params.slug} published={{invitation,plan:"premium"}} demoRsvp />;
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

  return <InvitePage slug={invitation.slug} published={{ invitation, plan: "premium" }} demoRsvp />;
}

function RsvpDemos() {
  const links = [["Matrimonio","mario-giulia"],["Compleanno","sofia-30"],["Battesimo","battesimo-ludovica"],
    ["Prima Comunione","comunione-andrea"],["Cresima","cresima-chiara"],["Baby Shower","baby-shower-anna"],["Gender Reveal","gender-reveal-alex"]];
  return <main className="mx-auto max-w-3xl px-5 py-10">
    <h1 className="font-editorial text-5xl">Prova la conferma di partecipazione</h1>
    <p className="mt-4">Apri un invito e scendi fino a «Parteciperai?». Usa un nome fittizio: le risposte di prova restano nella scheda.</p>
    <ul className="mt-6 grid gap-3 sm:grid-cols-2">{links.map(([label, slug]) =>
      <li key={slug}><a className="flex min-h-11 items-center rounded-xl border border-black/15 bg-white px-4 font-semibold underline" href={`/demo/${slug}`}>{label}</a></li>)}</ul>
  </main>;
}

function BirthdayDemos() {
  return <main className="mx-auto max-w-6xl px-4 py-8">
    <h1 className="font-editorial text-5xl">Compleanni Invitation PRO</h1>
    <a className="mt-3 inline-flex min-h-11 items-center underline" href="/demo/varianti-compleanno">Vedi le ambientazioni da collezione</a>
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

function VariantDemos() {
  const sections = [
    { family:"supereroi", id:"avventura", label:"Avventura" },
    { family:"principesse", id:"fiaba", label:"Fiaba" },
    { family:"calcio", id:"stadio", label:"Stadio" }
  ] as const;
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-7">
    <h1 className="font-editorial text-4xl sm:text-6xl">Ambientazioni Compleanno</h1>
    <p className="mt-2 text-sm text-black/75">Scegli una scenografia e prova l’apertura come la vedrà un invitato.</p>
    <nav aria-label="Categorie delle demo" className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
      {sections.map(({id,label}) => <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">{label}</a>)}
      <a href="#classici" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Temi classici</a>
    </nav>
    {sections.map(({family,id,label}) => <section key={id} id={id} data-birthday-collection className="mt-9" aria-labelledby={`titolo-${id}`}>
      <h2 id={`titolo-${id}`} className="font-editorial text-3xl">{label}</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {variantRoutes.filter(({variant}) => variant.family === family && !("catalogue" in variant)).map(({id,variant,slug}) => <a key={id} href={`/demo/${slug}`} className="overflow-hidden rounded-xl border border-black/15 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-700">
          <img src={`/demo/birthday-${birthdayVariantArtwork(id)}.webp`} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover" />
          <span className="block min-h-11 px-2.5 py-2 text-sm font-semibold">{variant.label}</span>
        </a>)}
      </div>
    </section>)}
    <section id="classici" className="mt-9" aria-labelledby="titolo-classici">
      <h2 id="titolo-classici" className="font-editorial text-3xl">Temi classici</h2>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 sm:grid-cols-3 lg:grid-cols-4">
        {Object.entries(birthdayThemes).map(([id,theme]) => <li key={id}>
          <a href={`/demo/compleanno-${id}`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">{theme.label}</a>
        </li>)}
      </ul>
    </section>
  </main>;
}
