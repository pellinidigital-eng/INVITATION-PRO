import type { BirthdayThemeId, EventTheme } from "@/lib/birthday-themes";

const variants = {
  squadra: { catalogue: "pending", family:"supereroi", label:"La squadra degli eroi", caption:"", mood:"alloy", artwork:"variant-cremisi", burst:"sparks", frame:"film" },
  ragnatela: { catalogue: "pending", family:"supereroi", label:"Acrobata della città", caption:"", mood:"aviation", artwork:"variant-aviazione", primary:"#a8223e", secondary:"#4975cf", burst:"ribbons", frame:"cut" },
  pantera: { catalogue: "pending", family:"supereroi", label:"Guardiano della notte", caption:"", mood:"storm", artwork:"variant-tuono", primary:"#634089", secondary:"#b4a1ef", burst:"sparks", frame:"film" },
  corte: { catalogue: "pending", family:"principesse", label:"Il ballo delle principesse", caption:"", mood:"midnight", artwork:"variant-mezzanotte", burst:"stars", frame:"arch" },
  sorelle: { catalogue: "pending", family:"principesse", label:"Le sorelle d’inverno", caption:"", mood:"frost", artwork:"variant-ghiaccio", burst:"stars", frame:"double" },
  cremisi: { family:"supereroi", label:"Laboratorio cremisi", caption:"Metallo caldo, energia e luci da officina", mood:"alloy", primary:"#9c2635", secondary:"#f0ad57", paper:"#fff1dd", ink:"#451922", material:"metal", burst:"sparks", frame:"film" },
  smeraldo: { family:"supereroi", label:"Furia di smeraldo", caption:"Un laboratorio invaso da energia verde", mood:"impact", primary:"#376b35", secondary:"#aad663", paper:"#edf4df", ink:"#213920", material:"satin", burst:"pixels", frame:"cut" },
  tuono: { family:"supereroi", label:"Trono del tuono", caption:"Roccia nordica, bronzo e lampi", mood:"storm", primary:"#42498c", secondary:"#c7d7fa", paper:"#171f3b", ink:"#f1f3ff", material:"metal", burst:"sparks", frame:"film" },
  aviazione: { family:"supereroi", label:"Squadriglia d’epoca", caption:"Un hangar, una bussola e colori da aeronautica", mood:"aviation", primary:"#315482", secondary:"#b74952", paper:"#fff3de", ink:"#243857", material:"satin", burst:"ribbons", frame:"line" },
  mezzanotte: { family:"principesse", label:"Ballo di mezzanotte", caption:"Un salone d’argento al chiaro di luna", mood:"midnight", primary:"#547fb0", secondary:"#c6def2", paper:"#eff7ff", ink:"#284062", material:"pearl", burst:"stars", frame:"arch" },
  biblioteca: { family:"principesse", label:"Biblioteca della rosa", caption:"Una rosa tra velluto e volumi dorati", mood:"rose", primary:"#96601f", secondary:"#c76c7f", paper:"#fff1d2", ink:"#502a29", material:"pearl", burst:"petals", frame:"double" },
  fondale: { family:"principesse", label:"Regno di corallo", caption:"Una grotta marina tra coralli e perle", mood:"tide", primary:"#116e79", secondary:"#f2a595", paper:"#e5f7f5", ink:"#16454c", material:"clear", burst:"stars", frame:"arch" },
  aurora: { family:"principesse", label:"Giardino dell’aurora", caption:"Rose rampicanti e il primo sole", mood:"rose", primary:"#92516b", secondary:"#e8b3a5", paper:"#fff0ed", ink:"#52293d", material:"satin", burst:"petals", frame:"arch" },
  lanterne: { family:"principesse", label:"Torre delle lanterne", caption:"Una valle di lavanda illuminata da lanterne", mood:"lantern", primary:"#794e92", secondary:"#e8b75b", paper:"#fbf2ff", ink:"#483250", material:"pearl", burst:"sparks", frame:"double" },
  ghiaccio: { family:"principesse", label:"Palazzo di cristallo", caption:"Un palazzo di ghiaccio fra montagne d’argento", mood:"frost", primary:"#2c789d", secondary:"#a1e2f5", paper:"#edfaff", ink:"#19495d", material:"clear", burst:"stars", frame:"cut" },
  inverno: { family:"principesse", label:"Rifugio d’inverno", caption:"Abeti, tessuti caldi e luce di un camino", mood:"hearth", primary:"#86445f", secondary:"#e3a859", paper:"#fff1e0", ink:"#472237", material:"satin", burst:"ribbons", frame:"line" },
  bianconera: { family:"calcio", label:"Tribuna bianconera", caption:"Il tunnel, i riflettori e una maglia a righe", mood:"stadium", club:"juventus", burst:"ribbons", frame:"film" },
  nerazzurra: { family:"calcio", label:"Notte nerazzurra", caption:"Una partita sotto la pioggia e la luce blu dei fari", mood:"stadium", club:"inter", burst:"sparks", frame:"film" },
  rossonera: { family:"calcio", label:"Curva rossonera", caption:"Tribune al crepuscolo e coriandoli cremisi", mood:"stadium", club:"milan", burst:"ribbons", frame:"cut" },
  azzurra: { family:"calcio", label:"Stadio sul golfo", caption:"Una maglia azzurra e il mare dietro gli spalti", mood:"stadium", club:"napoli", burst:"confetti", frame:"line" },
  giallorossa: { family:"calcio", label:"Serata giallorossa", caption:"Gradinate calde e riflettori dorati", mood:"stadium", club:"roma", burst:"sparks", frame:"double" }
} satisfies Record<string, {
  family: BirthdayThemeId; label:string; caption:string; mood:string; club?:string; artwork?:string; catalogue?:"pending";
  primary?:string; secondary?:string; paper?:string; ink?:string;
  material?:EventTheme["material"]; burst:EventTheme["burst"]; frame:EventTheme["frame"];
}>;

export const birthdayVariants = variants;
export type BirthdayVariantId = keyof typeof variants;

// Omit provisional aliases from new choices; existing drafts and links still resolve by ID.
export const availableBirthdayVariants = (Object.keys(variants) as BirthdayVariantId[])
  .map(id => [id, variants[id]] as const)
  .filter(([, variant]) => !("catalogue" in variant));
export function birthdayVariantArtwork(id: BirthdayVariantId) {
  const entry = variants[id];
  return "artwork" in entry ? entry.artwork : `variant-${id}`;
}
export function isBirthdayVariant(value: string | undefined): value is BirthdayVariantId {
  return Boolean(value && Object.hasOwn(birthdayVariants, value));
}

export function birthdayVariantFor(theme: BirthdayThemeId | undefined, id: string | undefined) {
  if (!isBirthdayVariant(id)) return undefined;
  const entry = birthdayVariants[id];
  if (entry.family !== theme) return undefined;
  return { ...entry, artwork:birthdayVariantArtwork(id), club: "club" in entry ? entry.club : undefined };
}
