import CommunionEmblem from "./CommunionEmblem";
import BaptismWaterEmblem from "./BaptismWaterEmblem";
import { useEffect, useState, type CSSProperties } from "react";
import { defaultEnvelopeColor, defaultSealColor, envelopeColorPattern, type Invitation, palettes } from "@/lib/invitation-data";
import { safeDate } from "@/lib/event-time";
import { guestDesign, guestHeadlineFont } from "@/lib/guest-design";
import { cleanSealMonogram } from "@/lib/invitation-utils";

const dateFormat = new Intl.DateTimeFormat("it-IT", { dateStyle: "long", timeZone: "UTC" });

const folds = [
  { side: "left", outline: "polygon(0 0, 10% 12%, 24% 31%, 52% 50%, 27% 68%, 9% 88%, 0 100%)" },
  { side: "right", outline: "polygon(100% 0, 90% 12%, 76% 31%, 48% 50%, 73% 68%, 91% 88%, 100% 100%)" },
  { side: "bottom", outline: "polygon(0 100%, 100% 100%, 85% 81%, 66% 63%, 50% 49%, 34% 63%, 15% 81%)" },
  { side: "top", outline: "polygon(0 0, 100% 0, 93% 12%, 88% 20%, 81% 26%, 73% 31%, 67% 39%, 57% 44%, 53% 50%, 50% 51%, 47% 50%, 43% 44%, 33% 39%, 27% 31%, 19% 26%, 12% 20%, 7% 12%)" }
] as const;

export function CeremonyEnvelope({ invitation, compact, opening, duration, onStart, onSkip }: {
  invitation: Invitation;
  compact: boolean;
  opening: boolean;
  duration: number;
  onStart: () => void;
  onSkip: () => void;
}) {
  const palette = palettes[invitation.palette as keyof typeof palettes] ?? palettes.champagne;
  const design = guestDesign(invitation);
  const font = guestHeadlineFont(invitation);
  const envelopeColor = invitation.envelopeColor && envelopeColorPattern.test(invitation.envelopeColor) ? invitation.envelopeColor : defaultEnvelopeColor;
  const sealColor = invitation.sealColor && envelopeColorPattern.test(invitation.sealColor) ? invitation.sealColor : defaultSealColor;
  const names = invitation.names.trim();
  const date = safeDate(invitation.date);
  const [stage, setStage] = useState<"folds" | "date" | "names">("folds");
  useEffect(() => {
    if (!opening) return;
    const first = window.setTimeout(() => setStage(date ? "date" : "names"), duration * 0.4);
    const last = date ? window.setTimeout(() => setStage("names"), duration * 0.67) : undefined;
    return () => { window.clearTimeout(first); window.clearTimeout(last); };
  }, [date, duration, opening]);
  const nameParts = invitation.eventType === "matrimonio" ? names.split(/\s*&\s*|\s+e\s+/iu) : [names];
  const initials = nameParts.slice(0, 2).map(name => name.match(/\p{L}/u)?.[0] ?? "").join("");
  const monogram = cleanSealMonogram(invitation.sealMonogram ?? "") || initials.toLocaleUpperCase("it-IT") || "✧";
  const style = {
    "--ceremony-duration": `${duration}ms`, "--envelope": envelopeColor,
    "--wax": sealColor, "--paper-color": palette.bg, "--paper-ink": palette.ink,
    "--paper-edge": palette.accent, "--paper-font": font.family, "--paper-weight": font.weight,
    "--paper-title-scale": Array.from(names.replace(/\s+/g, "")).length > 28 ? 0.73 : 1
  } as CSSProperties;

  return (
    <section className={`ceremony-screen ${compact ? "ceremony-screen--compact" : ""}`} style={style} data-ceremony-opening={opening} data-ceremony-stage={stage}
      data-opening-speed={invitation.openingSpeed ?? "elegante"} data-envelope-color={envelopeColor} data-ceremony-motif={design.motif}>
      <div className="ceremony-scenery" aria-hidden="true">
        <div className="ceremony-envelope-back" />
        <div className="ceremony-light" />
        <div className="ceremony-card">
          <div className="ceremony-card__border" />
          {design.motif === "communion-wheat" && <CommunionEmblem className="ceremony-card__communion" />}
          <span className="ceremony-card__ornament ceremony-card__ornament--top">{design.ornament}</span>
          <span className="ceremony-card__ornament ceremony-card__ornament--bottom">{design.ornament}</span>
          {date && <div className="ceremony-card__date" data-opening-card="date">
            <span className="ceremony-card__save">Save the date</span>
            <time dateTime={date}>{dateFormat.format(new Date(`${date}T12:00:00Z`))}</time>
          </div>}
          <div className="ceremony-card__names" data-opening-card="names">
            <span className="ceremony-eyebrow">{design.label}</span>
            <span className="ceremony-card__title">{names || "Il tuo evento"}</span>
          </div>
        </div>
        {folds.map(({ side, outline }) => (
          <div key={side} className={`ceremony-fold ceremony-fold--${side}`}>
            <div className="ceremony-fold__paper" style={{ clipPath: outline }}>
              {design.motif === "baptism-water"
                ? <BaptismWaterEmblem className="ceremony-fold__relief" />
                : design.motif === "communion-wheat"
                ? <CommunionEmblem className="ceremony-fold__relief" />
                : design.motif === "botanical"
                ? <img src="/openings/botanical-relief.webp" alt="" className="ceremony-fold__relief" />
                : <span className="ceremony-fold__mark">{design.ornament}</span>}
            </div>
          </div>
        ))}
        <div className="ceremony-seal" data-invitation-seal data-seal-color={sealColor}>
          <span className="ceremony-seal__wax" />
          <span className="ceremony-seal__imprint">{monogram}</span>
        </div>
      </div>
      {!opening && <button type="button" className="ceremony-trigger" aria-label="Apri l’invito" onClick={onStart}>
        <span>Tocca il sigillo per aprire</span>
      </button>}
      {opening && <button type="button" className="ceremony-skip" onClick={onSkip} autoFocus>Vai all’invito</button>}
    </section>
  );
}
