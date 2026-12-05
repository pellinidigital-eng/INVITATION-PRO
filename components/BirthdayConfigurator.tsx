import type { ChangeEvent } from "react";
import { birthdayVariantFor, birthdayVariants, birthdayVariantArtwork, type BirthdayVariantId } from "@/lib/birthday-variants";
import { BirthdayBalloons } from "@/components/BirthdayOpening";
import { balloonMaterials, balloonModes, birthdayArt, birthdayBackgrounds, birthdayBursts, birthdayButtons, birthdayCountdowns, birthdayDecorations, birthdayFrames, birthdaySeparators, birthdayThemes, defaultBirthdayTheme, footballPalettes, resolveBirthday, type BirthdayThemeId } from "@/lib/birthday-themes";
import type { Invitation } from "@/lib/invitation-data";

const details = [
  { key:"birthdayBackground", label:"Sfondo", choices:birthdayBackgrounds },
  { key:"birthdayBurst", label:"Effetti dell’apertura", choices:birthdayBursts },
  { key:"birthdayDecoration", label:"Decorazioni del palloncino e dell’invito", choices:birthdayDecorations },
  { key:"birthdayFrame", label:"Cornice fotografica", choices:birthdayFrames },
  { key:"birthdayCountdown", label:"Stile del countdown", choices:birthdayCountdowns },
  { key:"birthdayButton", label:"Stile dei pulsanti", choices:birthdayButtons },
  { key:"birthdaySeparator", label:"Separatore", choices:birthdaySeparators }
] as const;

const field = "mt-1 min-h-11 w-full rounded-lg border border-black/15 bg-white px-2 text-base";

export function BirthdayConfigurator({ invitation, update, readMedia }: {
  invitation: Invitation; update: (patch: Partial<Invitation>) => void;
  readMedia: (event: ChangeEvent<HTMLInputElement>, slot: "themeArtwork" | "themeBadge" | "themeCharacter") => void;
}) {
  const themeId = invitation.birthdayTheme ?? defaultBirthdayTheme;
  const theme = resolveBirthday(invitation);
  const variants = Object.entries(birthdayVariants).filter(([, variant]) => variant.family === themeId);
  function selectTheme(id: BirthdayThemeId, variant?: BirthdayVariantId) {
    update({ birthdayVariant:variant, birthdayTheme:id, opening:"balloon", font:"Coordinato all’evento", footballPalette:undefined,
      balloonMode:undefined, balloonMaterial:undefined, balloonColor:undefined, birthdayPrimary:undefined, birthdaySecondary:undefined,
      birthdayBackground:undefined, birthdayBurst:undefined, birthdayFrame:undefined, birthdayDecoration:undefined,
      birthdayCountdown:undefined, birthdayButton:undefined, birthdaySeparator:undefined, birthdayFarewell:undefined });
  }
  return <section className="space-y-4 rounded-[26px] border border-black/10 bg-white p-3 sm:p-5" aria-label="Configuratore compleanno">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-semibold">Tema compleanno</h2>
      <a href="/demo/compleanni" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Vedi le demo</a>
    </div>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {Object.entries(birthdayThemes).map(([id,item]) => <button key={id} type="button" aria-pressed={themeId === id}
        onClick={() => selectTheme(id as BirthdayThemeId)} className="overflow-hidden rounded-lg border border-black/15 text-left aria-pressed:ring-2 aria-pressed:ring-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-700">
        <img src={birthdayArt(item)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
        <span className="block min-h-11 p-2 text-sm font-semibold">{item.label}</span>
      </button>)}
    </div>
    {variants.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Ambientazioni">
      {variants.map(([id,item]) => <button key={id} type="button" aria-pressed={invitation.birthdayVariant === id}
          onClick={() => selectTheme(themeId,id as BirthdayVariantId)} className="overflow-hidden rounded-lg border border-black/15 text-left aria-pressed:ring-2 aria-pressed:ring-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-700">
          <img src={`/demo/birthday-${birthdayVariantArtwork(id as BirthdayVariantId)}.webp`} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
          <span className="block min-h-11 p-2 text-sm font-semibold">{item.label}</span>
        </button>)}
    </div>}
    {themeId === "calcio" && <label className="block text-sm font-medium">Palette calcio
      <select className={field} value={invitation.footballPalette ?? birthdayVariantFor(themeId,invitation.birthdayVariant)?.club ?? ""} onChange={(event) => update({ footballPalette:(event.target.value || undefined) as Invitation["footballPalette"], birthdayPrimary:undefined,birthdaySecondary:undefined })}>
        {!invitation.birthdayVariant && <option value="">Verde campo</option>}
        {Object.entries(footballPalettes).map(([id,item]) => <option key={id} value={id}>{item.label}</option>)}
      </select>
    </label>}
    <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <legend className="mb-2 font-semibold">Palloncini</legend>
      <label className="text-sm font-medium">Età del festeggiato
        <input aria-label="Età del festeggiato" className={field} type="number" min="1" max="100" step="1" value={invitation.birthdayAge ?? ""} placeholder={themeId === "diciotto" ? "18" : undefined} onChange={(event) => update({ birthdayAge:event.target.value })} />
      </label>
      <label className="text-sm font-medium">Numero sul palloncino
        <input aria-label="Numero sul palloncino" className={field} type="number" min="1" max="100" step="1" value={invitation.balloonNumber ?? ""} placeholder={theme.age ?? theme.number ?? "Come l’età"} onChange={(event) => update({ balloonNumber:event.target.value })} />
      </label>
      <label className="text-sm font-medium">Composizione
        <select className={field} value={theme.mode} onChange={event => update({balloonMode:event.target.value as Invitation["balloonMode"]})}>
          {Object.entries(balloonModes).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium">Materiale
        <select className={field} value={theme.material} onChange={event => update({balloonMaterial:event.target.value as Invitation["balloonMaterial"]})}>
          {Object.entries(balloonMaterials).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium">Colore del palloncino
        <input className={field} type="color" value={theme.color} onInput={event=>update({balloonColor:event.currentTarget.value})} />
      </label>
      <label className="text-sm font-medium">Velocità dell’apertura
        <select className={field} value={invitation.openingSpeed ?? "elegante"} onChange={event=>update({openingSpeed:event.currentTarget.value as Invitation["openingSpeed"]})}>
          <option value="rapida">Rapida</option><option value="elegante">Elegante</option><option value="cinematografica">Cinematografica</option>
        </select>
      </label>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={invitation.birthdaySound === "on"} onChange={event=>update({birthdaySound:event.target.checked ? "on" : undefined})} /> Effetto sonoro facoltativo</label>
    </fieldset>
    <div className="overflow-hidden rounded-lg p-4" aria-label="Anteprima palloncini" style={{background:theme.paper,color:theme.ink}}>
      <h3 className="text-center text-sm font-semibold">Anteprima palloncini</h3>
      <div className="bday-config-preview"><BirthdayBalloons invitation={invitation} /></div>
    </div>
    <details className="rounded-lg border border-black/10 p-3">
      <summary className="cursor-pointer text-sm font-semibold">Personalizza il tema</summary>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm">Colore principale<input type="color" className={field} value={theme.primary} onInput={event=>update({birthdayPrimary:event.currentTarget.value})} /></label>
        <label className="text-sm">Colore secondario<input type="color" className={field} value={theme.secondary} onInput={event=>update({birthdaySecondary:event.currentTarget.value})} /></label>
        {details.map(({key,label,choices}) => <label key={key} className="text-sm">{label}
          <select className={field} value={invitation[key] ?? ""} onChange={event=>update({ [key]:event.target.value || undefined })}>
            <option value="">Coordinato al tema</option>
            {Object.entries(choices).map(([id,name])=><option key={id} value={id}>{name}</option>)}
          </select>
        </label>)}
        <label className="text-sm sm:col-span-2">Chiusura dell’invito<input className={field} maxLength={170} value={invitation.birthdayFarewell ?? ""} placeholder={theme.farewell} onChange={event=>update({birthdayFarewell:event.target.value})} /></label>
      </div>
    </details>
    <details className="rounded-lg border border-black/10 p-3">
      <summary className="min-h-11 cursor-pointer text-sm font-semibold">Immagini e stemmi personalizzati</summary>
      <p className="text-sm text-black/75">Puoi sostituire l’ambientazione del tema e aggiungere un personaggio o uno stemma. I file JPEG, PNG e WebP possono essere caricati solo se hai il diritto di usarli e condividerli.</p>
      <label className="my-2 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={invitation.themeRights === "confirmed"}
        onChange={event => update(event.target.checked ? {themeRights:"confirmed",birthdayTheme:themeId} : {themeRights:undefined,themeArtwork:undefined,themeBadge:undefined,themeCharacter:undefined,publishedLink:undefined})} /> Confermo di avere i diritti di utilizzo e condivisione</label>
      {invitation.themeRights === "confirmed" && ([ ["themeArtwork", "Ambientazione o copertina"], ["themeBadge", "Personaggio o stemma"], ["themeCharacter", "Personaggio sul lato destro"] ] as const).map(([slot,label]) => <div key={slot} className="mb-3">
        <label className="block text-sm font-medium">{label}<input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full min-w-0 text-sm" onChange={event => readMedia(event,slot)} /></label>
        {invitation[slot] && <div className="mt-2 flex items-center gap-2"><img src={invitation[slot]} alt={`Anteprima ${label.toLowerCase()}`} className="size-12 rounded-md object-cover" />
          <button type="button" className="min-h-11 text-sm underline" onClick={() => update({[slot]:undefined,publishedLink:undefined})}>Ripristina {label.toLowerCase()}</button></div>}
      </div>)}
    </details>
    <p className="text-sm text-black/75">Musica suggerita: {theme.music}. Puoi caricare un brano autorizzato nel pannello dei media.</p>
  </section>;
}
