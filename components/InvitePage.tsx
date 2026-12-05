"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { motion } from "framer-motion";
import { Download, MessageCircle, QrCode, Volume2 } from "lucide-react";
import { resolveBirthday } from "@/lib/birthday-themes";
import { blankInvitation, Invitation, palettes, planFeatures, ProductPlan } from "@/lib/invitation-data";
import { decodeInvitation, emailInviteLink, encodeInvitation, publishedInviteCode, whatsappInviteLink } from "@/lib/share";
import { findInvitation } from "@/lib/storage";
import { normalizeInvitation } from "@/lib/invitation-utils";
import { InvitationOpening } from "@/components/InvitationOpening";
import type { RsvpSettings } from "@/lib/rsvp-values";
import { TemplateStage } from "@/components/TemplateStage";


export function InvitePage({ slug, published, canEdit = false, rsvp, demoRsvp = false }: {
  slug: string;
  canEdit?: boolean;
  rsvp?: RsvpSettings;
  demoRsvp?: boolean;
  published?: { invitation: Invitation; plan: ProductPlan };
}) {
  const [invitation, setInvitation] = useState<Invitation>(published?.invitation ?? blankInvitation);
  const [qr, setQr] = useState("");
  const [loading, setLoading] = useState(!published);
  const [editorView, setEditorView] = useState(false);
  const [shortLinkUnavailable, setShortLinkUnavailable] = useState(false);
  const [opened, setOpened] = useState(false);
  const invitationContent = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [url, setUrl] = useState("");
  const [musicOn, setMusicOn] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const gallery = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);

  function openPhoto(index: number) {
    setPhoto(index);
    gallery.current?.showModal();
  }

  async function toggleMusic() {
    if (!audio.current) return;
    if (!audio.current.paused) {
      audio.current.pause();
      return;
    }
    setAudioError(false);
    try { await audio.current.play(); }
    catch { setAudioError(true); }
  }
  const [plan, setPlan] = useState<ProductPlan>(published?.plan ?? "premium");
  const palette = palettes[invitation.palette as keyof typeof palettes] ?? palettes.champagne;
  const features = planFeatures[plan];
  const birthday = invitation.eventType === "compleanno" && invitation.birthdayTheme ? resolveBirthday(invitation) : undefined;
  useEffect(() => {
    const address = new URL(window.location.href);
    const fromEditor = canEdit && address.searchParams.get("editor") === "1";
    setShortLinkUnavailable(fromEditor && address.searchParams.get("short") === "unavailable");
    address.searchParams.delete("editor");
    address.searchParams.delete("short");
    setOpened(false);
    setLoading(false);
    if (published) {
      setUrl(address.toString());
      setPlan(published.plan);
      setEditorView(false);
      setInvitation(published.invitation);
      setUnavailable(false);
      return;
    }
    const found = findInvitation(slug);
    const payload = address.searchParams.get("d");
    const planParam = address.searchParams.get("p");
    const showEditor = fromEditor && payload === null && Boolean(found);
    setEditorView(showEditor);
    const activePlan = planParam === "free" ? "free" : "premium";
    const code = showEditor && found ? publishedInviteCode(found, activePlan) : undefined;
    if (code) {
      address.pathname = `/i/${code}`;
      address.search = "";
    } else if (showEditor && found) {
      address.searchParams.set("d", encodeInvitation(found));
    }
    setUrl(address.toString());
    setPlan(activePlan);
    const isLocalSnapshot = found && (payload === null || payload === encodeInvitation(found));
    if (payload === null && !showEditor) {
      setUnavailable(true);
      return;
    }
    const decoded = decodeInvitation(payload, isLocalSnapshot ? found : blankInvitation);
    if (!decoded) {
      setUnavailable(true);
      return;
    }
    const shared = normalizeInvitation(decoded);
    setInvitation({ ...shared, slug });
    setUnavailable(false);
  }, [slug, published, canEdit]);

  useEffect(() => {
    if (!url || !editorView) return;
    QRCode.toDataURL(url, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 1100,
      color: { dark: palette.ink, light: "#ffffff" }
    }).then(setQr).catch(() => setQr(""));
  }, [url, palette.ink, editorView]);

  useEffect(() => {
    if (opened) invitationContent.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [opened]);

  async function downloadQr() {
    if (!url) return;
    if (!features.qrDownload) return;
    const printQr = await QRCode.toDataURL(url, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: 2400,
      color: { dark: "#111111", light: "#ffffff" }
    });
    const link = document.createElement("a");
    link.href = printQr;
    link.download = `${invitation.slug}-qr-print-2400px.png`;
    link.click();
  }

  if (loading) return <main className="min-h-screen" aria-busy="true" style={{ background: palette.bg }} />;
  const hasOpening = features.premiumAnimations && invitation.opening && invitation.opening !== "direct";
  const immersive = !unavailable && !editorView && !opened && hasOpening && (invitation.opening === "envelope" || (invitation.eventType === "compleanno" && invitation.opening === "balloon"));

  return (
    <main className={immersive ? "ceremony-viewport relative" : "relative min-h-screen"} style={{ background: birthday?.paper ?? palette.bg, color: birthday?.ink ?? palette.ink }}>
      {editorView && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 bg-white px-4 py-3 text-sm text-[#15151b] sm:px-8">
          <a className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={`/?edit=${encodeURIComponent(slug)}&p=${plan}`}>← Modifica invito</a>
          <a className="inline-flex min-h-11 items-center rounded-full bg-[#15151b] px-4 font-semibold text-white" href={whatsappInviteLink(invitation, url)} target="_blank" rel="noreferrer">Condividi su WhatsApp</a>
          <a className="inline-flex min-h-11 items-center rounded-full border border-black/10 px-4 font-semibold" href={emailInviteLink(invitation, url)}>Invia via email</a>
          {shortLinkUnavailable && <p role="status" className="w-full text-sm">Link breve temporaneamente non disponibile. Puoi usare il link standard o rigenerare l’invito più tardi.</p>}
        </header>
      )}
      {unavailable ? (
        <section className="grid min-h-screen place-items-center px-5 text-center">
          <div className="max-w-md rounded-[32px] border p-8 shadow-soft-xl" style={{ borderColor: `${palette.accent}33`, background: `${palette.bg}dd` }}>
            <p className="text-sm uppercase tracking-[.22em]" style={{ color: palette.accent }}>Invito non disponibile</p>
            <h1 className="mt-3 font-editorial text-5xl leading-none">Questo link non è più attivo.</h1>
            <p className="mt-5 leading-7 opacity-70">L&apos;invito potrebbe essere stato eliminato o il link potrebbe non essere completo. Chiedi agli organizzatori un nuovo QR o un nuovo link.</p>
          </div>
        </section>
      ) : hasOpening && !opened ? (
        <InvitationOpening invitation={invitation} onOpen={() => setOpened(true)} />
      ) : (
      <div ref={invitationContent} className={opened ? "ceremony-arrival" : undefined}>
      {features.music && invitation.music && <audio ref={audio} src={invitation.music} preload="none" loop
        onPlaying={() => setMusicOn(true)} onPause={() => setMusicOn(false)} onWaiting={() => setMusicOn(false)}
        onError={() => { setMusicOn(false); setAudioError(true); }} />}
      <TemplateStage invitation={invitation} plan={plan} rsvp={demoRsvp ? { code:slug, settings:{ enabled:true, deadline:"" }, demo:true } : rsvp ? { code:slug, settings:rsvp } : undefined} showQr={editorView} onCoverClick={() => openPhoto(0)}>
      <div className="mx-auto max-w-2xl">
        {editorView && (
          <motion.div id="qr-section" initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="overflow-hidden rounded-[30px] border" style={{ borderColor: `${palette.accent}33`, background: `${palette.bg}cc` }}>
            <div className="flex items-center justify-between">
              <div className="p-6 pb-3">
                <p className="text-sm uppercase tracking-[.22em]" style={{ color: palette.accent }}>QR invite</p>
                <h3 className="mt-2 text-2xl font-semibold">Scansiona e apri</h3>
                <p className="mt-2 text-sm leading-6 opacity-65">Perfetto per partecipazioni fisiche, locandine e storie social.</p>
              </div>
              <div className="mr-6 grid h-12 w-12 place-items-center rounded-full" style={{ background: `${palette.accent}22`, color: palette.accent }}><QrCode /></div>
            </div>
            <div className="px-6 pb-6">
              {qr && (
                <div className="relative rounded-[28px] bg-white p-4 shadow-inner-glow">
                  <div className="absolute left-1/2 top-3 h-1 w-16 -translate-x-1/2 rounded-full" style={{ background: palette.accent }} />
                  <img className="mx-auto mt-3 w-full max-w-[260px]" src={qr} alt="QR code invito" />
                  <div className="mt-3 rounded-2xl bg-black/[.04] px-3 py-2 text-center text-xs text-black/55">Apre direttamente questo invito da smartphone</div>
                </div>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={downloadQr} className="inline-flex items-center justify-center gap-2 rounded-full bg-black px-4 py-3 text-sm font-semibold text-white opacity-100 disabled:opacity-55" disabled={!features.qrDownload}>
                  <Download size={17} /> {features.qrDownload ? "QR stampa" : "Premium"}
                </button>
                <a className="inline-flex items-center justify-center gap-2 rounded-full border px-4 py-3 text-sm font-semibold" style={{ borderColor: `${palette.accent}55` }} href={`https://wa.me/?text=${encodeURIComponent(`Apri l'invito: ${url}`)}`} target="_blank" rel="noreferrer">
                  <MessageCircle size={17} /> WhatsApp
                </a>
              </div>
            </div>
          </motion.div>
        )}

        {invitation.images.length > 0 && (
          <section aria-label="Foto dell’evento" className={invitation.images.length > 1 ? "mt-4 border-t pt-5" : undefined} style={{ borderColor: `${palette.accent}40` }}>
            {invitation.images.length > 1 && <div className="flex flex-wrap justify-center gap-3">
              {invitation.images.slice(1).map((image, index) => (
                <button key={`${index}-${image.slice(0, 40)}`} type="button" className="w-[min(100%,12rem)]" aria-label={`Apri foto ${index + 2}`} onClick={() => openPhoto(index + 1)}>
                  <img className="aspect-[4/3] w-full object-cover" src={image} alt="" loading="lazy" />
                </button>
              ))}
            </div>}
            <dialog ref={gallery} aria-label={`Foto ${photo + 1} di ${invitation.images.length}`} className="m-auto w-auto max-w-[96vw] bg-[#15151b] p-3 text-white backdrop:bg-black/85">
              <form method="dialog" className="flex justify-end"><button className="min-h-11 px-4" autoFocus>Chiudi foto</button></form>
              {invitation.images[photo] && <img src={invitation.images[photo]} alt={`Foto ${photo + 1} dell’evento`} className="max-h-[78dvh] max-w-full object-contain" />}
            </dialog>
          </section>
        )}

        {invitation.video && (
          <div className="mt-10 overflow-hidden rounded-[30px] border" style={{ borderColor: `${palette.accent}33` }}>
            <video className="w-full" src={invitation.video} controls playsInline />
          </div>
        )}

        {features.music && invitation.music && (
          <button type="button" aria-pressed={musicOn} onClick={toggleMusic} className="mt-6 min-h-11 rounded-full border px-4 py-3 text-sm" style={{ borderColor: `${palette.accent}33`, background: `${palette.bg}dd` }}>
            <span className="inline-flex items-center gap-2"><Volume2 size={16} /> {musicOn ? "Metti in pausa la musica" : "Avvia musica"}</span>
          </button>
        )}
        {audioError && <p role="status" className="mt-2 text-sm">La musica non è disponibile. Puoi riprovare.</p>}
      </div>
      </TemplateStage>
      </div>
      )}
    </main>
  );
}
