import { useEffect, useRef, useState, type CSSProperties } from "react";
import { birthdayArt, resolveBirthday } from "@/lib/birthday-themes";
import type { Invitation } from "@/lib/invitation-data";
import { getInvitationFont } from "@/lib/invitation-fonts";

export function BirthdayBalloons({ invitation, onPop }: { invitation: Invitation; onPop?: () => void }) {
  const theme = resolveBirthday(invitation);
  const digits = theme.mode !== "classic" && theme.number ? Array.from(theme.number) : [];
  const balloons = digits.length ? digits : [null];
  const badge = theme.badge && <img className="bday-balloon__badge" src={theme.badge} alt="" />;
  const mixed = theme.mode === "mixed" && digits.length > 0;
  return <div className="bday-balloons" data-balloon-count={balloons.length} data-balloon-mode={theme.mode} data-balloon-material={theme.material}
    data-mixed={mixed} data-bday-mood={theme.mood} style={{"--balloon-colour":theme.color, "--balloon-trim":theme.secondary, "--balloon-count":balloons.length, "--balloon-art": theme.mood ? `url("${theme.image ?? birthdayArt(theme)}")` : undefined} as CSSProperties}>
    {mixed && <span className="bday-balloon bday-balloon--side bday-balloon--left" aria-hidden="true"><span className="bday-balloon__skin"><span>{theme.mood ? "" : theme.ornament}</span>{badge}</span></span>}
    {balloons.map((digit,index) => {
      const style = {"--balloon-order":index} as CSSProperties;
      const skin = <span className="bday-balloon__skin" aria-hidden="true"><span>{digit ?? theme.age ?? (theme.mood ? "" : theme.ornament)}</span>{badge}</span>;
      const className = `bday-balloon ${digit === null ? "bday-balloon--round" : "bday-balloon--digit"}`;
      return onPop ? <button className={className} key={`${index}-${digit}`} type="button" style={style} onClick={onPop}
        aria-label={digit === null ? "Fai scoppiare il palloncino" : `Fai scoppiare il palloncino ${digit}, posizione ${index + 1}`}>{skin}</button>
        : <span className={className} key={`${index}-${digit}`} style={style} aria-hidden="true">{skin}</span>;
    })}
    {mixed && <span className="bday-balloon bday-balloon--side bday-balloon--right" aria-hidden="true"><span className="bday-balloon__skin"><span>{theme.mood ? "" : theme.ornament}</span>{badge}</span></span>}
  </div>;
}

function playPop() {
  try {
    const audio = new AudioContext();
    const samples = Math.floor(0.24 * audio.sampleRate);
    const buffer = audio.createBuffer(1, samples, audio.sampleRate);
    const signal = buffer.getChannelData(0);
    for (let index = 0; index < samples; index++) signal[index] = (Math.random() * 2 - 1) * Math.exp(-index / (samples * 0.15));
    const source = audio.createBufferSource();
    const level = audio.createGain();
    level.gain.value = 0.2;
    source.buffer = buffer;
    source.connect(level).connect(audio.destination);
    source.onended = () => { void audio.close().catch(() => undefined); };
    source.start();
    void audio.resume().catch(() => { void audio.close().catch(() => undefined); });
  } catch { /* Audio availability never delays the opening. */ }
}

const particles = Array.from({length:32},(_,index) => {
  const angle = index * Math.PI * 2 / 32;
  const reach = 20 + 5 * (index % 6);
  return {x:`${Math.cos(angle)*reach}vmin`, y:`${Math.sin(angle)*reach}vmin`, angle:`${index*47}deg`, delay:index%5};
});

export function BirthdayOpening({ invitation, compact, opening, duration, onStart, onSkip }: {
  invitation: Invitation; compact: boolean; opening: boolean; duration: number;
  onStart: () => void; onSkip: () => void;
}) {
  const theme = resolveBirthday(invitation);
  const age = theme.age ?? theme.number;
  const [reveal, setReveal] = useState(false);
  const popped = useRef(false);
  const [sound, setSound] = useState(invitation.birthdaySound === "on");
  const font = getInvitationFont(invitation.font === "Coordinato all’evento" ? theme.font : invitation.font);
  useEffect(() => {
    if (!opening) return;
    const timer = window.setTimeout(() => setReveal(true), duration * 0.38);
    return () => window.clearTimeout(timer);
  }, [duration, opening]);

  function pop() {
    if (popped.current) return;
    popped.current = true;
    onStart();
    if (sound && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) playPop();
  }

  return <section className={`bday-opening ${compact ? "bday-opening--compact" : ""}`} data-bday-opening={opening}
    data-bday-theme={invitation.birthdayTheme ?? "elegante"} data-birthday-variant={invitation.birthdayVariant}
    data-bday-mood={theme.mood} data-bday-stage-photo={theme.mood && !theme.image ? theme.mood : undefined} data-bday-extra-balloons={invitation.balloonMode === "mixed" ? "true" : undefined}
    data-bday-background={theme.background} data-bday-burst={theme.burst}
    style={{"--bday-art":`url("${theme.image ?? birthdayArt(theme)}")`, "--bday-primary":theme.primary, "--bday-secondary":theme.secondary,
      "--bday-paper":theme.paper, "--bday-ink":theme.ink, "--bday-duration":`${duration}ms`, "--bday-font":font.family} as CSSProperties}>
    <div className="bday-opening__copy"><span>{theme.label}</span></div>
    <div className="bday-character-layer" aria-hidden="true">
      {theme.badge && <img className="bday-character bday-character--left" src={theme.badge} alt="" />}
      {theme.character && <img className="bday-character bday-character--right" src={theme.character} alt="" />}
    </div>
    <div className="bday-opening__stage">
      <BirthdayBalloons invitation={invitation} onPop={opening ? undefined : pop} />
      {opening && <div className="bday-burst" aria-hidden="true">
        {particles.map(({x,y,angle,delay},index) => <i key={index} style={{"--particle-x":x,"--particle-y":y,"--particle-angle":angle,"--particle-delay":delay} as CSSProperties} />)}
      </div>}
    </div>
    {reveal && <div className="bday-opening__reveal" data-birthday-reveal>
      <p>Buon compleanno</p><strong>{invitation.names || "Il tuo compleanno"}</strong>
      {age && <p className="bday-opening__age">{age} {age === "1" ? "anno" : "anni"}</p>}
    </div>}
    <div className="bday-opening__controls">
      {opening ? <button type="button" onClick={onSkip} autoFocus>Vai all’invito</button> : <>
        <p>{theme.mode === "classic" || !theme.number ? "Tocca il palloncino" : "Tocca un palloncino"}</p>
        <button type="button" aria-pressed={sound} onClick={() => setSound(!sound)}>Suono {sound ? "attivo" : "disattivato"}</button>
      </>}
    </div>
  </section>;
}
