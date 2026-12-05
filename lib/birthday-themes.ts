import type { Invitation } from "@/lib/invitation-data";
import { birthdayVariantFor } from "@/lib/birthday-variants";

export const balloonMaterials = {
  metal: "Metallizzato", satin: "Satinato", pearl: "Perlato", glitter: "Glitterato", clear: "Trasparente"
} as const;
export const balloonModes = { classic: "Classico", number: "Numero", mixed: "Numeri e decorazioni" } as const;
export const birthdayBackgrounds = { rays: "Raggi", dots: "Pois", grid: "Griglia", waves: "Onde", night: "Notte", paper: "Carta" } as const;
export const birthdayBursts = { confetti: "Coriandoli", sparks: "Scintille", stars: "Stelle", ribbons: "Nastri", pixels: "Pixel", petals: "Petali" } as const;
export const birthdayFrames = { double: "Doppia bordatura", arch: "Arco", cut: "Angoli smussati", film: "Pellicola", line: "Filo sottile" } as const;
export const birthdayCountdowns = { display: "Numeri grandi", scoreboard: "Tabellone", editorial: "Editoriale" } as const;
export const birthdayButtons = { solid: "Pieno", outline: "Contorno", link: "Sottolineato" } as const;
export const birthdaySeparators = { rule: "Filetto", dotted: "Puntini", stepped: "Segmenti" } as const;
export const birthdayDecorations = { theme: "Simbolo del tema", stars: "Stelle", dots: "Puntini", plain: "Senza simbolo" } as const;

export const footballPalettes = {
  juventus: { label:"Juventus", primary:"#26262b", secondary:"#dddce1", paper:"#f8f7fa", ink:"#17171b" },
  inter: { label:"Inter", primary:"#1747ae", secondary:"#191d2d", paper:"#eaf0ff", ink:"#152142" },
  milan: { label:"Milan", primary:"#b91f3d", secondary:"#252329", paper:"#fff0f2", ink:"#35121c" },
  napoli: { label:"Napoli", primary:"#0a689e", secondary:"#9be1fa", paper:"#e5f8ff", ink:"#113348" },
  roma: { label:"Roma", primary:"#8e2a41", secondary:"#f2af4a", paper:"#fff3da", ink:"#421e25" },
  custom: { label:"Personalizzati", primary:"#176849", secondary:"#b9d765", paper:"#eff7e4", ink:"#163329" }
} as const;

export type EventTheme = {
  label: string; caption: string; artwork: string; primary: string; secondary: string; paper: string; ink: string;
  font: string; ornament: string; music: string; farewell: string;
  background: keyof typeof birthdayBackgrounds; burst: keyof typeof birthdayBursts;
  frame: keyof typeof birthdayFrames; countdown: keyof typeof birthdayCountdowns;
  button: keyof typeof birthdayButtons; separator: keyof typeof birthdaySeparators;
  material: keyof typeof balloonMaterials; mode: keyof typeof balloonModes;
};

export const birthdayThemes = {
  supereroi: { label:"Supereroi", caption:"Una missione tra i grattacieli", artwork:"heroes", primary:"#243894", secondary:"#f5ba49", paper:"#fff4d8", ink:"#151d48", font:"Modern grotesk", ornament:"⚡", music:"Orchestra d’avventura strumentale", farewell:"Missione compiuta. Grazie per far parte della squadra!", background:"rays", burst:"sparks", frame:"cut", countdown:"display", button:"solid", separator:"stepped", material:"metal", mode:"mixed" },
  principesse: { label:"Principesse e castelli", caption:"Un ballo in un castello di fiaba", artwork:"castle", primary:"#9855a4", secondary:"#e9b7dc", paper:"#fff1f7", ink:"#481c4a", font:"Great Vibes", ornament:"♛", music:"Valzer delicato per archi e arpa", farewell:"Grazie per aver reso magico questo giorno.", background:"waves", burst:"petals", frame:"arch", countdown:"editorial", button:"outline", separator:"rule", material:"pearl", mode:"classic" },
  calcio: { label:"Calcio", caption:"Si entra in campo", artwork:"football", primary:"#176849", secondary:"#b9d765", paper:"#eff7e4", ink:"#163329", font:"Modern grotesk", ornament:"⚽", music:"Percussioni da stadio, senza cori ufficiali", farewell:"Grazie per aver giocato nella mia squadra!", background:"grid", burst:"ribbons", frame:"line", countdown:"scoreboard", button:"solid", separator:"stepped", material:"satin", mode:"mixed" },
  dinosauri: { label:"Dinosauri", caption:"Una spedizione nella giungla", artwork:"dinosaurs", primary:"#426039", secondary:"#e4b85b", paper:"#f5efd8", ink:"#263520", font:"Soft rounded", ornament:"✣", music:"Percussioni leggere e suoni della foresta", farewell:"Grazie, esploratori, per questa avventura giurassica!", background:"dots", burst:"petals", frame:"arch", countdown:"display", button:"outline", separator:"dotted", material:"satin", mode:"mixed" },
  unicorni: { label:"Unicorni", caption:"Arcobaleni e nuvole iridescenti", artwork:"unicorn", primary:"#8355a3", secondary:"#8edbd7", paper:"#faf1ff", ink:"#41265e", font:"Quicksand", ornament:"✦", music:"Campanelli e melodie giocose", farewell:"Grazie per aver portato un po’ di magia!", background:"waves", burst:"stars", frame:"arch", countdown:"display", button:"outline", separator:"dotted", material:"pearl", mode:"mixed" },
  gaming: { label:"Gaming", caption:"Pronti per il prossimo livello?", artwork:"gaming", primary:"#146063", secondary:"#75f4e3", paper:"#172634", ink:"#e6fff6", font:"DM Sans", ornament:"▦", music:"Chiptune originale in stile arcade", farewell:"Livello completato. Grazie per aver giocato!", background:"grid", burst:"pixels", frame:"cut", countdown:"scoreboard", button:"outline", separator:"stepped", material:"metal", mode:"number" },
  spazio: { label:"Spazio", caption:"Una festa in orbita", artwork:"space", primary:"#635eb2", secondary:"#e2cbfd", paper:"#1c2041", ink:"#f5eefe", font:"Cinzel", ornament:"☾", music:"Ambient spaziale con sintetizzatori morbidi", farewell:"Grazie per aver viaggiato con me tra le stelle.", background:"night", burst:"stars", frame:"film", countdown:"editorial", button:"outline", separator:"dotted", material:"clear", mode:"mixed" },
  safari: { label:"Safari", caption:"Una festa nella savana", artwork:"safari", primary:"#875131", secondary:"#eac56c", paper:"#fff0d3", ink:"#49311e", font:"Caveat", ornament:"✤", music:"Percussioni acustiche e chitarra leggera", farewell:"Grazie per questa giornata da esploratori!", background:"waves", burst:"petals", frame:"line", countdown:"editorial", button:"link", separator:"dotted", material:"satin", mode:"classic" },
  corse: { label:"Auto da corsa", caption:"Via, si parte!", artwork:"racing", primary:"#ac2236", secondary:"#f4b745", paper:"#fff1db", ink:"#421822", font:"Modern grotesk", ornament:"▧", music:"Rock strumentale dal ritmo veloce", farewell:"Grazie per essere arrivati al traguardo con me!", background:"rays", burst:"sparks", frame:"film", countdown:"scoreboard", button:"solid", separator:"stepped", material:"metal", mode:"number" },
  elegante: { label:"Compleanno elegante", caption:"Una serata speciale", artwork:"elegant", primary:"#7b344b", secondary:"#e6c587", paper:"#fff5e7", ink:"#40212b", font:"Cormorant Garamond", ornament:"❦", music:"Pianoforte e jazz strumentale", farewell:"Grazie per aver reso memorabile questa serata.", background:"paper", burst:"petals", frame:"double", countdown:"editorial", button:"link", separator:"rule", material:"pearl", mode:"classic" },
  diciotto: { label:"18 anni", caption:"Una nuova era", artwork:"eighteen", primary:"#793b92", secondary:"#f7c5e1", paper:"#251a38", ink:"#fff1fb", font:"Playfair Display", ornament:"✷", music:"Disco strumentale con basso morbido", farewell:"Diciotto candeline. Grazie per questo nuovo inizio!", background:"night", burst:"sparks", frame:"double", countdown:"display", button:"outline", separator:"dotted", material:"glitter", mode:"mixed" },
  adulti: { label:"Compleanno adulti", caption:"Un brindisi a un altro anno", artwork:"adult", primary:"#27635f", secondary:"#dec187", paper:"#eaf6ef", ink:"#153c38", font:"Libre Baskerville", ornament:"◆", music:"Soul strumentale o trio jazz", farewell:"Grazie per il brindisi e per tutti i ricordi.", background:"paper", burst:"ribbons", frame:"double", countdown:"editorial", button:"link", separator:"rule", material:"metal", mode:"number" }
} satisfies Record<string, EventTheme>;

export type BirthdayThemeId = keyof typeof birthdayThemes;
export const defaultBirthdayTheme = "elegante" satisfies BirthdayThemeId;
export type FootballPalette = keyof typeof footballPalettes;

export function isBirthdayTheme(value: string | undefined): value is BirthdayThemeId {
  return Boolean(value && Object.hasOwn(birthdayThemes, value));
}

export function birthdayArt(theme: EventTheme) {
  return `/demo/birthday-${theme.artwork}.webp`;
}

export function birthdayAge(value: string | undefined) {
  return value && /^(?:[1-9][0-9]?|100)$/.test(value) ? value : undefined;
}

function choice<T extends object>(value: string | undefined, options: T): keyof T | undefined {
  return value && Object.hasOwn(options, value) ? value as keyof T : undefined;
}

function color(value: string | undefined) {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : undefined;
}

export function normalizeBirthday(invitation: Invitation): Partial<Invitation> {
  return {
    birthdayTheme: isBirthdayTheme(invitation.birthdayTheme) ? invitation.birthdayTheme : undefined,
    birthdayVariant: birthdayVariantFor(invitation.birthdayTheme, invitation.birthdayVariant) ? invitation.birthdayVariant : undefined,
    themeRights: invitation.eventType === "compleanno" && invitation.themeRights === "confirmed" ? "confirmed" : undefined,
    themeArtwork: invitation.eventType === "compleanno" && invitation.themeRights === "confirmed" ? invitation.themeArtwork : undefined,
    themeBadge: invitation.eventType === "compleanno" && invitation.themeRights === "confirmed" ? invitation.themeBadge : undefined,
    themeCharacter: invitation.eventType === "compleanno" && invitation.themeRights === "confirmed" ? invitation.themeCharacter : undefined,
    footballPalette: choice(invitation.footballPalette, footballPalettes),
    birthdayAge: birthdayAge(invitation.birthdayAge), balloonNumber: birthdayAge(invitation.balloonNumber),
    balloonMode: choice(invitation.balloonMode, balloonModes), balloonMaterial: choice(invitation.balloonMaterial, balloonMaterials),
    balloonColor: color(invitation.balloonColor), birthdayPrimary: color(invitation.birthdayPrimary), birthdaySecondary: color(invitation.birthdaySecondary),
    birthdayBackground: choice(invitation.birthdayBackground, birthdayBackgrounds), birthdayBurst: choice(invitation.birthdayBurst, birthdayBursts),
    birthdayFrame: choice(invitation.birthdayFrame, birthdayFrames), birthdayDecoration: choice(invitation.birthdayDecoration, birthdayDecorations),
    birthdayCountdown: choice(invitation.birthdayCountdown, birthdayCountdowns), birthdayButton: choice(invitation.birthdayButton, birthdayButtons),
    birthdaySeparator: choice(invitation.birthdaySeparator, birthdaySeparators), birthdaySound: invitation.birthdaySound === "on" ? "on" : undefined,
    birthdayFarewell: typeof invitation.birthdayFarewell === "string" ? invitation.birthdayFarewell.trim().slice(0, 170) || undefined : undefined
  };
}

function themeVisual(value: string | undefined) {
  return value && (/^\/media\/[A-Za-z0-9_-]{16}\/theme-(art|badge|character)$/.test(value) || /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) ? value : undefined;
}

export function resolveBirthday(invitation: Partial<Invitation>) {
  const fallback = birthdayThemes[invitation.birthdayTheme ?? defaultBirthdayTheme] ?? birthdayThemes.elegante;
  const variant = birthdayVariantFor(invitation.birthdayTheme, invitation.birthdayVariant);
  const base: EventTheme = { ...fallback, ...variant };
  const preset = invitation.footballPalette ?? variant?.club;
  const colours = invitation.birthdayTheme === "calcio" && preset && Object.hasOwn(footballPalettes,preset) ? footballPalettes[preset as FootballPalette] : undefined;
  const ornament = invitation.birthdayDecoration === "plain" ? "" : invitation.birthdayDecoration === "stars" ? "✦" : invitation.birthdayDecoration === "dots" ? "•••" : base.ornament;
  return {
    ...base, mood: variant?.mood, image: invitation.themeRights === "confirmed" ? themeVisual(invitation.themeArtwork) : undefined,
    badge: invitation.themeRights === "confirmed" ? themeVisual(invitation.themeBadge) : undefined,
    character: invitation.themeRights === "confirmed" ? themeVisual(invitation.themeCharacter) : undefined,
    paper: colours?.paper ?? base.paper, ink: colours?.ink ?? base.ink,
    primary: color(invitation.birthdayPrimary) ?? colours?.primary ?? base.primary,
    secondary: color(invitation.birthdaySecondary) ?? colours?.secondary ?? base.secondary,
    background: invitation.birthdayBackground ?? base.background, burst: invitation.birthdayBurst ?? base.burst,
    frame: invitation.birthdayFrame ?? base.frame, countdown: invitation.birthdayCountdown ?? base.countdown,
    button: invitation.birthdayButton ?? base.button, separator: invitation.birthdaySeparator ?? base.separator,
    farewell: invitation.birthdayFarewell ?? base.farewell, ornament,
    material: invitation.balloonMaterial ?? base.material, mode: invitation.balloonMode ?? base.mode,
    color: color(invitation.balloonColor) ?? color(invitation.birthdayPrimary) ?? colours?.primary ?? base.primary,
    age: birthdayAge(invitation.birthdayAge), number: birthdayAge(invitation.balloonNumber) ?? birthdayAge(invitation.birthdayAge) ?? (invitation.birthdayTheme === "diciotto" ? "18" : undefined)
  };
}

export function birthdayDemoSlugs() {
  return [
    ...Object.keys(birthdayThemes).map(theme => `compleanno-${theme}`),
    ...Object.keys(footballPalettes).filter(palette => palette !== "custom").map(palette => `compleanno-calcio-${palette}`)
  ];
}
