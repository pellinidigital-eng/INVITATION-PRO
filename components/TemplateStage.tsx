"use client";

import BaptismWaterEmblem from "./BaptismWaterEmblem";
import CommunionEmblem from "./CommunionEmblem";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarPlus, Expand, MapPin, MessageCircle, QrCode } from "lucide-react";
import { calendarFile, eventTiming, eventTimeZone, safeDate, safeTime } from "@/lib/event-time";
import { guestDesign, guestHeadlineFont } from "@/lib/guest-design";
import { birthdayArt, resolveBirthday } from "@/lib/birthday-themes";
import { GuestRsvp } from "@/components/GuestRsvp";
import type { RsvpSettings } from "@/lib/rsvp-values";
import { cleanWhatsApp } from "@/lib/invitation-utils";
import { buildInviteCopy } from "@/lib/copy-engine";
import { additionalTemplates, Invitation, palettes, planFeatures, ProductPlan, templates } from "@/lib/invitation-data";

type Props = {
  invitation: Invitation;
  compact?: boolean;
  capture?: boolean;
  showQr?: boolean;
  plan?: ProductPlan;
  onCoverClick?: () => void;
  children?: ReactNode;
  rsvp?: { code:string; settings:RsvpSettings; demo?:boolean };
};

const dateFormat = new Intl.DateTimeFormat("it-IT", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: eventTimeZone
});

export function TemplateStage({ invitation, compact = false, capture = false, plan = "premium", showQr = false, onCoverClick, children, rsvp }: Props) {
  const reducedMotion = useReducedMotion();
  const [mapOpen, setMapOpen] = useState(false);
  const palette = palettes[invitation.palette as keyof typeof palettes] ?? palettes.champagne;
  const design = guestDesign(invitation);
  const birthday = invitation.eventType === "compleanno" && invitation.birthdayTheme ? resolveBirthday(invitation) : undefined;
  const ornament = birthday?.ornament ?? design.ornament;
  const font = guestHeadlineFont(invitation);
  const copy = buildInviteCopy(invitation);
  const template = templates.find((item) => item.id === invitation.template) ?? templates[0];
  const extra = additionalTemplates.find((item) => item.id === invitation.template);
  const artwork = extra && "artwork" in extra ? extra.artwork : undefined;
  const date = safeDate(invitation.date);
  const time = safeTime(invitation.time);
  const dateLabel = date ? dateFormat.format(new Date(`${date}T12:00:00Z`)) : "";
  const whatsapp = cleanWhatsApp(invitation.whatsapp);
  const cover = invitation.images[0];
  const names = invitation.names || "Il tuo evento";
  const Title = compact ? "h2" : "h1";
  const reveal = reducedMotion || compact ? {} : {
    initial: { opacity: 0.96, y: 12 }, whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.15 }, transition: { duration: 0.58, ease: "easeOut" as const }
  };
  const paperStyle = {
    "--guest-paper": palette.bg, "--guest-soft": palette.soft, "--guest-ink": palette.ink,
    "--guest-accent": palette.accent, "--guest-accent-secondary": palette.accent2,
    "--guest-template": template.preview,
    "--paper-fiber": `${palette.accent}0a`, "--paper-border": `${palette.accent}80`,
    "--paper-fine-border": `${palette.accent}40`, "--paper-frame": `${palette.accent}99`,
    "--paper-divider": `${palette.accent}70`,
    "--guest-signature": font.family, "--guest-signature-weight": font.weight,
    "--guest-title-size": Array.from(names.replace(/\s+/g, "")).length > 27 ? "0.76" : "1",
    ...(birthday && {
      "--guest-paper":birthday.paper, "--guest-soft":birthday.paper, "--guest-ink":birthday.ink,
      "--guest-accent":birthday.primary, "--guest-accent-secondary":birthday.secondary,
      "--paper-fiber":`${birthday.primary}12`, "--paper-border":`${birthday.primary}80`,
      "--paper-fine-border":`${birthday.primary}40`, "--paper-frame":`${birthday.primary}99`, "--paper-divider":`${birthday.primary}70`
    })
  } as CSSProperties;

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

  return (
    <article id={capture ? "invite-capture" : undefined} className={`guest-paper ${compact ? "guest-paper--compact" : ""}`} style={paperStyle}
      data-birthday-theme={birthday ? invitation.birthdayTheme : undefined} data-birthday-variant={birthday ? invitation.birthdayVariant : undefined} data-bday-mood={birthday?.mood} data-bday-background={birthday?.background}
      data-bday-frame={birthday?.frame} data-bday-countdown={birthday?.countdown} data-bday-buttons={birthday?.button}
      data-bday-separator={birthday?.separator} data-event-motif={design.motif} data-template={template.id} data-template-align={extra?.align ?? "center"}>
      <header className="guest-front">
        <div className="guest-front__copy">
          {birthday?.character && <img src={birthday.character} alt="" className="bday-guest-badge" /> }
          {birthday?.badge && <img src={birthday.badge} alt="" className="bday-guest-badge" /> }
          {invitation.logo && <img src={invitation.logo} alt="Logo dell’evento" className="guest-logo" />}
          {design.motif === "baptism-water" ? <BaptismWaterEmblem className="guest-baptism-emblem" />
            : design.motif === "communion-wheat" ? <CommunionEmblem className="guest-communion-emblem" />
            : <Ornament mark={ornament} />}
          <p className="guest-kicker">{birthday?.label ?? (compact ? template.name : design.label)}</p>
          <Title tabIndex={compact ? undefined : -1} className="guest-signature guest-name">{names}</Title>
          {birthday?.age && <p className="bday-guest-age">{birthday.age} {birthday.age === "1" ? "anno" : "anni"}</p>}
          {copy.writingOpening && <p className="guest-writing">{copy.writingOpening}</p>}
          {invitation.description && <p className="guest-description">{invitation.description}</p>}
        </div>
        {cover && (
          <figure className="guest-cover">
            {onCoverClick ? <button className="guest-cover__button" type="button" aria-label="Apri foto di copertina" onClick={onCoverClick}>
              <img src={cover} alt="" decoding="async" fetchPriority="high" />
              <span aria-hidden="true"><Expand size={18} /></span>
            </button> : <img src={cover} alt="" decoding="async" />}
          </figure>
        )}
        {!cover && birthday && <img src={birthday.image ?? birthdayArt(birthday)} className="bday-cover-art"
          data-bday-stage-photo={!birthday.image ? birthday.mood : undefined} alt="" decoding="async" />}
        {!cover && !birthday && artwork && <img src={artwork.src} alt="" className="guest-artwork" data-position={artwork.position} />}
      </header>

      {invitation.story && <motion.section className="guest-section guest-story" {...reveal}>
        <Ornament mark={ornament} />
        <h2>La nostra storia</h2>
        <p>{invitation.story}</p>
      </motion.section>}

      {(date || invitation.place || invitation.dressCode) && <motion.section className="guest-section guest-details" aria-label="Dettagli dell’evento" {...reveal}>
        <Ornament mark={ornament} />
        <dl className="guest-details__list">
          {date && <div className="guest-detail guest-detail--when">
            <dt>Quando</dt>
            <dd><time dateTime={time ? `${date}T${time}` : date}>{dateLabel}</time>{time && <span className="guest-hour">Ore {time}</span>}</dd>
            {!compact && <dd>
              <button type="button" className="guest-action" onClick={downloadCalendar}><CalendarPlus size={15} aria-hidden="true" /> Scarica per il calendario</button>
            </dd>}
          </div>}
          {invitation.place && <div className="guest-detail" data-guest-location>
            <dt>Dove</dt><dd>{invitation.place}</dd>
            {!compact && <dd className="guest-map-actions">
              <a className="guest-action" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(invitation.place)}`} target="_blank" rel="noreferrer"><MapPin size={15} aria-hidden="true" /> Indicazioni</a>
              <button type="button" className="guest-action" aria-expanded={mapOpen} aria-controls="event-map" onClick={() => setMapOpen(!mapOpen)}>{mapOpen ? "Nascondi mappa" : "Mostra mappa"}</button>
            </dd>}
          </div>}
          {invitation.dressCode && <div className="guest-detail"><dt>Abbigliamento</dt><dd>{invitation.dressCode}</dd></div>}
        </dl>
        {!compact && invitation.place && <div id="event-map" hidden={!mapOpen} className="guest-map">
          {mapOpen && <iframe title="Google Maps" loading="lazy" src={`https://maps.google.com/maps?q=${encodeURIComponent(invitation.place)}&t=&z=13&ie=UTF8&iwloc=&output=embed`} />}
        </div>}
        {!compact && date && <Countdown date={date} time={time} label={copy.countdown} />}
      </motion.section>}

      {children}

      {!compact && rsvp && <GuestRsvp {...rsvp} whatsappUrl={!rsvp.demo && whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(copy.whatsapp)}` : undefined} />}
      {!compact && <motion.footer className="guest-section guest-farewell" {...reveal}>
        <Ornament mark={ornament} />
        {whatsapp && !rsvp && <a className="guest-action guest-action--rsvp" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(copy.whatsapp)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} aria-hidden="true" /> Conferma la presenza</a>}
        <p>{birthday?.farewell ?? design.farewell}</p>
        {invitation.names && <p className="guest-signature guest-farewell__name">{invitation.names}</p>}
        {showQr && <a className="guest-action" href="#qr-section"><QrCode size={15} aria-hidden="true" /> QR automatico</a>}
      </motion.footer>}
      {planFeatures[plan].watermark && <p className="guest-watermark">Invitation PRO Demo</p>}
    </article>
  );
}

function Ornament({ mark }: { mark: string }) {
  return <div className="guest-ornament" aria-hidden="true">{mark && <span>{mark}</span>}</div>;
}

function Countdown({ date, time, label }: { date: string; time: string; label: string }) {
  const [now, setNow] = useState<number>();
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === undefined) return null;
  const timing = eventTiming(date, time, now);
  if (timing.phase === "past") return <p className="guest-countdown">L’evento si è concluso.</p>;
  if (timing.phase === "today") return <p className="guest-countdown">Oggi è il giorno dell’evento.</p>;
  if (timing.phase !== "future") return null;
  const seconds = Math.floor(timing.remaining / 1000);
  return (
    <div className="guest-countdown" data-guest-countdown>
      <p className="guest-kicker">{label}</p>
      <dl>
        {[["Giorni", Math.floor(seconds / 86400)], ["Ore", Math.floor(seconds / 3600) % 24], ["Minuti", Math.floor(seconds / 60) % 60], ["Secondi", seconds % 60]].map(([unit, value]) => (
          <div key={unit}><dt>{unit}</dt><dd>{String(value).padStart(2, "0")}</dd></div>
        ))}
      </dl>
    </div>
  );
}
