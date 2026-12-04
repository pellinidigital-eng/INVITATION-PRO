"use client";

import { useEffect, useState } from "react";
import type React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarPlus, Clock3, MapPin, MessageCircle, QrCode, Shirt, Sparkles } from "lucide-react";
import { calendarFile, eventTiming, eventTimeZone, safeDate, safeTime } from "@/lib/event-time";
import { cleanWhatsApp } from "@/lib/invitation-utils";
import { buildInviteCopy } from "@/lib/copy-engine";
import { additionalTemplates, Invitation, palettes, planFeatures, ProductPlan, templates } from "@/lib/invitation-data";

import { getInvitationFont } from "@/lib/invitation-fonts";

type Props = {
  invitation: Invitation;
  compact?: boolean;
  capture?: boolean;
  showQr?: boolean;
  plan?: ProductPlan;
};

type Palette = (typeof palettes)[keyof typeof palettes];

const templateStyles = {
  lumiere: { align: "items-center text-center", frame: "max-w-3xl", radius: "rounded-[34px]", rule: true },
  botanica: { align: "items-start text-left", frame: "max-w-4xl", radius: "rounded-[30px]", rule: false },
  cinema: { align: "items-center text-center", frame: "max-w-3xl", radius: "rounded-[28px]", rule: true },
  atelier: { align: "items-center text-center", frame: "max-w-3xl", radius: "rounded-[36px]", rule: false },
  playful: { align: "items-start text-left", frame: "max-w-4xl", radius: "rounded-[28px]", rule: false },
  executive: { align: "items-start text-left", frame: "max-w-4xl", radius: "rounded-[24px]", rule: true }
} as const;

export function TemplateStage({ invitation, compact = false, capture = false, plan = "premium", showQr = false }: Props) {
  const reducedMotion = useReducedMotion();
  const palette = palettes[invitation.palette as keyof typeof palettes] ?? palettes.champagne;
  const copy = buildInviteCopy(invitation);
  const template = templates.find((item) => item.id === invitation.template) ?? templates[0];
  const extra = additionalTemplates.find((item) => item.id === invitation.template);
  const artwork = extra && "artwork" in extra ? extra.artwork : undefined;
  const templateStyle = extra
    ? { align: extra.align === "center" ? "items-center text-center" : "items-start text-left", frame: "max-w-3xl", radius: "", rule: true }
    : templateStyles[invitation.template as keyof typeof templateStyles] ?? templateStyles.lumiere;
  const features = planFeatures[plan];
  const date = safeDate(invitation.date);
  const time = safeTime(invitation.time);
  const dateLabel = date ? new Intl.DateTimeFormat("it-IT", {
    day: "2-digit", month: "long", year: "numeric", timeZone: eventTimeZone
  }).format(new Date(`${date}T12:00:00Z`)) : "";
  function downloadCalendar() {
    const event = calendarFile(invitation);
    if (!event) return;
    const url = URL.createObjectURL(new Blob([event], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "invito.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const whatsappDigits = cleanWhatsApp(invitation.whatsapp);
  const [mapOpen, setMapOpen] = useState(false);
  const whatsappUrl = whatsappDigits ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(copy.whatsapp)}` : "";
  const heroImage = invitation.images[0];
  const name = invitation.names || "Il tuo evento";
  const font = getInvitationFont(invitation.font);
  const headlineFont = { fontFamily: font.family, fontWeight: font.weight };
  const heroFontSize = nameFontSize(name, compact);
  const Title = compact ? "h2" : "h1";
  const dark = palette.bg === "#101114";
  const surface = dark ? "rgba(16,17,20,.74)" : "rgba(255,255,255,.72)";
  const softSurface = dark ? "rgba(255,255,255,.08)" : "rgba(255,255,255,.68)";
  const illustration = artwork && (
    <div className="relative mx-auto aspect-[5/3] w-full max-w-lg overflow-hidden rounded-[24px]">
      <img
        src={artwork.src}
        alt=""
        className={`absolute left-0 h-auto w-full ${artwork.position === "top" ? "top-0" : "bottom-0"}`}
      />
    </div>
  );

  return (
    <section
      id={capture ? "invite-capture" : undefined}
      className={`relative overflow-hidden ${compact ? "min-h-[620px] rounded-[28px]" : "min-h-screen"}`}
      style={{ background: palette.bg, color: palette.ink }}
    >
      <HeroBackground invitation={invitation} palette={palette} image={heroImage} />

      <div className={`relative z-10 mx-auto flex ${compact ? "min-h-[620px] px-4 py-5" : "min-h-screen px-5 py-10 sm:px-8 sm:py-14"} ${templateStyle.align}`}>
        <motion.div
          className={`mx-auto flex w-full ${templateStyle.frame} flex-col ${templateStyle.align}`}
          initial={reducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: compact ? 0.55 : 0.9, ease: "easeInOut" }}
        >
          {invitation.logo && <img src={invitation.logo} alt="Logo dell’evento" className="mb-4 h-auto max-h-20 max-w-36 object-contain" />}
          {artwork?.position === "top" && <div className="mb-4 w-full">{illustration}</div>}
          <div
            className={`w-full border ${templateStyle.radius} ${compact ? "px-5 py-7" : "px-5 py-8 sm:px-10 sm:py-11"} shadow-[0_24px_80px_rgba(15,20,30,.12)] backdrop-blur-xl`}
            style={{ background: surface, borderRadius: extra?.radius, borderColor: `${palette.accent}30` }}
          >
            <div className={`flex flex-wrap items-center gap-3 ${templateStyle.align.includes("center") ? "justify-center" : "justify-between"}`}>
              {compact && (
              <span className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-semibold uppercase tracking-[.16em]" style={{ borderColor: `${palette.accent}40`, color: palette.accent, background: softSurface }}>
                <Sparkles size={13} />
                {template.name}
              </span>
              )}
              {!compact && <span className="text-xs font-medium uppercase tracking-[.18em] opacity-55">{invitation.eventType.replace("-", " ")}</span>}
            </div>

            {templateStyle.rule && <div className="mx-auto mt-7 h-px w-20" style={{ background: `${palette.accent}70` }} />}

            <p className={`${compact ? "mt-7 text-[11px]" : "mt-9 text-xs"} max-w-2xl uppercase tracking-[.22em] opacity-65`}>
              {copy.title}
            </p>

            <Title
              className="mx-auto mt-4 max-w-[980px] whitespace-normal text-balance font-editorial font-medium leading-[.98] tracking-normal [hyphens:none] [overflow-wrap:break-word] [word-break:normal]"
              style={{ ...headlineFont, fontSize: heroFontSize }}
            >
              {name}
            </Title>

            {(copy.writingOpening || invitation.description) && <p className={`${compact ? "mt-5 text-sm leading-6" : "mt-6 text-base leading-8 sm:text-lg"} mx-auto max-w-2xl opacity-76`}>
              {copy.writingOpening ?? invitation.description}
            </p>}

            {copy.writingOpening && invitation.description && (
              <p className="mt-3 max-w-2xl whitespace-pre-wrap break-words leading-relaxed opacity-75">{invitation.description}</p>
            )}

            {!compact && (
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {whatsappUrl ? (
                  <a className="inline-flex min-h-12 items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold shadow-[0_12px_34px_rgba(0,0,0,.14)]" style={{ background: palette.soft, color: palette.ink }} href={whatsappUrl} target="_blank" rel="noreferrer">
                    <MessageCircle size={17} /> Conferma la presenza
                  </a>
                ) : null}
                {date && (
                  <button type="button" className="inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold backdrop-blur-xl" style={{ borderColor: `${palette.accent}45`, background: softSurface }} onClick={downloadCalendar}>
                    <CalendarPlus size={17} /> Scarica per il calendario
                  </button>
                )}
                {showQr && (
                <a className="inline-flex min-h-12 items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold backdrop-blur-xl" style={{ borderColor: `${palette.accent}45`, background: softSurface }} href="#qr-section">
                  <QrCode size={17} /> QR automatico
                </a>
                )}
              </div>
            )}
          </div>

          {invitation.story && (
            <section className="mt-4 w-full rounded-[24px] border p-5" style={{ borderColor: `${palette.accent}28`, background: surface }}>
              <h2 className="text-3xl" style={headlineFont}>La nostra storia</h2>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{invitation.story}</p>
            </section>
          )}

          {(dateLabel || invitation.place || invitation.dressCode) && (
            <div className={`mt-4 grid w-full gap-2 ${compact ? "grid-cols-3" : "gap-3 sm:grid-cols-3"}`}>
              {dateLabel && <InfoCard compact={compact} icon={<Clock3 size={17} />} label="Quando" value={`${dateLabel}${time ? `, ${time}` : ""}`} palette={palette} />}
              {invitation.place && <InfoCard compact={compact} icon={<MapPin size={17} />} label="Dove" value={invitation.place} palette={palette} />}
              {invitation.dressCode && <InfoCard compact={compact} icon={<Shirt size={17} />} label="Dress code" value={invitation.dressCode} palette={palette} />}
            </div>
          )}
          {artwork?.position === "bottom" && <div className="mt-4 w-full">{illustration}</div>}
        </motion.div>
      </div>

      {features.watermark && (
        <div className="pointer-events-none absolute bottom-5 right-5 z-20 rounded-full border px-4 py-2 text-xs font-semibold backdrop-blur-xl" style={{ borderColor: `${palette.accent}44`, background: surface }}>
          Invitation PRO Demo
        </div>
      )}

      {!compact && (invitation.place || date) && (
        <section className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 gap-5 px-5 pb-8 sm:px-8 lg:grid-cols-2">
            {invitation.place && <div className="border-t p-6" style={{ borderColor: `${palette.accent}28`, background: surface }}>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.18em]" style={{ color: palette.accent }}><MapPin size={15} /> Location</div>
              <div className="mt-3 text-balance text-2xl font-semibold leading-tight">{invitation.place}</div>
              <a className="mt-5 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold" style={{ background: palette.soft, color: palette.ink }} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(invitation.place)}`} target="_blank" rel="noreferrer">
                Apri Google Maps
              </a>
              {!mapOpen && <button type="button" className="ml-3 min-h-11 underline" onClick={() => setMapOpen(true)}>Mostra mappa</button>}
              {mapOpen && <div className="mt-5 h-44 overflow-hidden rounded-2xl bg-black/10">
                <iframe
                  title="Google Maps"
                  className="h-full w-full"
                  loading="lazy"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(invitation.place)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                />
              </div>}
            </div>}
            {date && <div className="border-t p-6" style={{ borderColor: `${palette.accent}28`, background: surface }}>
              <div className="text-xs font-semibold uppercase tracking-[.18em]" style={{ color: palette.accent }}>{copy.countdown}</div>
              <Countdown date={date} time={time} palette={palette} />
            </div>}
        </section>
      )}
    </section>
  );
}

function HeroBackground({ invitation, palette, image }: { invitation: Invitation; palette: Palette; image?: string }) {
  const model = additionalTemplates.find((item) => item.id === invitation.template);
  const isCinema = invitation.template === "cinema";
  const imageOverlay = isCinema
    ? "linear-gradient(180deg, rgba(7,8,10,.30), rgba(7,8,10,.78))"
    : `linear-gradient(180deg, ${palette.bg}d8, ${palette.bg}f6)`;
  return (
    <>
      {image ? (
        <img className="absolute inset-0 h-full w-full object-cover" src={image} alt="" />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: model?.preview ?? `linear-gradient(145deg, ${palette.bg}, ${palette.soft} 56%, ${palette.bg})`
          }}
        />
      )}
      <div className="absolute inset-0" style={{ background: image ? imageOverlay : `linear-gradient(180deg, ${palette.bg}22, ${palette.bg}f4)` }} />
      <div className="absolute inset-x-0 top-0 h-40" style={{ background: `linear-gradient(180deg, ${palette.bg}, transparent)` }} />
    </>
  );
}

function InfoCard({ compact = false, icon, label, value, palette }: { compact?: boolean; icon: React.ReactNode; label: string; value: string; palette: Palette }) {
  return (
    <div className={`flex flex-col justify-between border ${compact ? "min-h-[86px] rounded-[18px] p-3" : "min-h-[112px] rounded-[24px] p-4 sm:p-5"}`} style={{ borderColor: `${palette.accent}26`, background: palette.bg === "#101114" ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.74)" }}>
      <div className={`flex items-center gap-2 font-semibold uppercase opacity-58 ${compact ? "text-[9px] tracking-[.11em]" : "text-[11px] tracking-[.18em]"}`}>
        {!compact && <span style={{ color: palette.accent }}>{icon}</span>}
        {label}
      </div>
      <div className={`mt-3 text-balance font-semibold leading-snug ${compact ? "line-clamp-2 text-[11px]" : "text-base sm:text-lg"}`}>{value}</div>
    </div>
  );
}

function Countdown({ date, time, palette }: { date: string; time: string; palette: Palette }) {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === undefined) return null;
  const timing = eventTiming(date, time, now);
  if (timing.phase === "past") return <p className="mt-4 text-lg">L’evento si è concluso.</p>;
  if (timing.phase === "today") return <p className="mt-4 text-lg">Oggi è il giorno dell’evento.</p>;
  if (timing.phase !== "future") return null;
  const diff = timing.remaining;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return (
    <div className="mt-4 grid grid-cols-4 gap-2">
      {[
        ["Giorni", days],
        ["Ore", hours],
        ["Min", minutes],
        ["Sec", Math.floor((diff % 60000) / 1000)]
      ].map(([label, value]) => (
        <div key={label} className="min-w-0 rounded-2xl px-1 py-3 text-center" style={{ background: palette.soft }}>
          <div className="text-2xl font-semibold sm:text-3xl">{value}</div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[.16em] opacity-62">{label}</div>
        </div>
      ))}
    </div>
  );
}

function nameFontSize(name: string, compact: boolean) {
  const letters = Array.from(name.replace(/\s+/g, "")).length;
  if (compact) {
    if (letters > 30) return "clamp(2rem, 8vw, 3rem)";
    if (letters > 20) return "clamp(2.25rem, 9vw, 3.45rem)";
    return "clamp(2.65rem, 11vw, 4.15rem)";
  }
  if (letters > 34) return "clamp(2.7rem, 6.6vw, 4.8rem)";
  if (letters > 24) return "clamp(3.1rem, 7.8vw, 5.8rem)";
  return "clamp(3.7rem, 9vw, 6.9rem)";
}
