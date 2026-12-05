"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { acceptsResponses, parseRsvpAnswer, type RsvpAnswer, type RsvpSettings } from "@/lib/rsvp-values";

const blank: RsvpAnswer = { name:"", attending:true, adults:1, children:0, notes:"" };
const isCode = (value:string) => /^[a-f0-9]{48}$/.test(value);
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2,"0")).join("");

function Counter({ label, value, disabled, change }: {label:string; value:number; disabled:boolean; change:(value:number)=>void}) {
  const name = label.toLowerCase();
  return <div className="rsvp-counter" role="group" aria-label={label}>
    <span>{label}</span>
    <div className="rsvp-counter__controls">
      <button type="button" aria-label={`Diminuisci ${name}`} disabled={disabled || value === 0} onClick={() => change(value-1)}><Minus size={18} aria-hidden="true" /></button>
      <output aria-label={`Numero ${name}`} aria-live="polite">{value}</output>
      <button type="button" aria-label={`Aumenta ${name}`} disabled={disabled || value === 25} onClick={() => change(value+1)}><Plus size={18} aria-hidden="true" /></button>
    </div>
  </div>;
}

export function GuestRsvp({ code, settings, demo = false, whatsappUrl }: { code:string; settings:RsvpSettings; demo?:boolean; whatsappUrl?:string }) {
  const id = useId();
  const memorySlot = `invitation-pro:rsvp:${demo ? "demo" : "guest"}:v1:${code}:last`;
  const [answer,setAnswer] = useState(blank);
  const [choice,setChoice] = useState<boolean>();
  const [activeKey,setActiveKey] = useState("");
  const [rememberedKey,setRememberedKey] = useState("");
  const [entryCode,setEntryCode] = useState("");
  const [revealCode,setRevealCode] = useState(false);
  const [saved,setSaved] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [manageMessage,setManageMessage] = useState("");
  const pending = useRef("");
  const locked = useRef(false);
  const nameField = useRef<HTMLInputElement>(null);
  const codeField = useRef<HTMLInputElement>(null);
  const open = acceptsResponses(settings);

  useEffect(() => {
    try {
      const prior = sessionStorage.getItem(memorySlot) ?? "";
      if (isCode(prior)) setRememberedKey(prior);
    } catch { /* Optional tab memory; no persistent browser-wide storage. */ }
  },[memorySlot]);

  function update(patch: Partial<RsvpAnswer>) {
    setAnswer(current => ({ ...current, ...patch }));
    setMessage("");
  }

  function edit() {
    setSaved(false);
    setMessage("");
    window.requestAnimationFrame(() => nameField.current?.focus());
  }

  function keepCode(secret:string) {
    setActiveKey(secret);
    setRememberedKey(secret);
    try { sessionStorage.setItem(memorySlot,secret); } catch { /* The code is still available in this view. */ }
  }

  async function send(action: "load" | "save", form?: FormData) {
    if (locked.current) return;
    const valid = action === "save" && choice !== undefined ? parseRsvpAnswer({...answer,attending:choice}) : null;
    if (action === "save" && !valid) {
      setMessage("Controlla il nome e indica almeno un partecipante se hai scelto di venire.");
      return;
    }
    const secret = action === "load" ? entryCode.trim().toLowerCase() : activeKey || pending.current || newKey();
    if (!isCode(secret)) { setManageMessage("Inserisci il codice personale completo."); return; }
    if (action === "save") pending.current = secret;
    locked.current = true;
    setBusy(true);
    setMessage("");
    setManageMessage("");
    try {
      let loaded: RsvpAnswer | null = null;
      if (demo) {
        const slot = `invitation-pro:rsvp-demo:v1:${code}:${secret}`;
        if (action === "load") loaded = parseRsvpAnswer(JSON.parse(sessionStorage.getItem(slot) ?? "null"));
        else sessionStorage.setItem(slot, JSON.stringify(valid));
      } else {
        const result = await fetch(`/api/rsvp/${code}`,{
          method:"POST", headers:{ "Content-Type":"application/json" },
          body:JSON.stringify({ action,key:secret,answer:valid ?? undefined,website:form?.get("website") })
        });
        const value = await result.json();
        if (!result.ok) throw new Error(value.error);
        if (action === "load") loaded = parseRsvpAnswer(value.answer);
      }

      if (action === "load" && !loaded) {
        throw new Error(demo ? "Nessuna risposta di prova con questo codice in questa scheda." : "Risposta non disponibile.");
      }
      keepCode(secret);
      pending.current = "";
      setEntryCode("");
      setRevealCode(false);
      if (loaded) {
        setAnswer(loaded);
        setChoice(loaded.attending);
        setManageMessage("Risposta caricata. Ora puoi modificarla e salvarla.");
        edit();
      } else {
        setSaved(true);
      }
    } catch (error) {
      const feedback = error instanceof Error ? error.message : "Impossibile completare la richiesta.";
      if (action === "load") setManageMessage(feedback);
      else setMessage(feedback);
    } finally { locked.current = false; setBusy(false); }
  }

  async function copyCode() {
    if (!rememberedKey) return;
    try {
      await navigator.clipboard.writeText(rememberedKey);
      setManageMessage("Codice copiato.");
    } catch {
      codeField.current?.select();
      setManageMessage("Selezionato. Copia il codice con il comando del tuo dispositivo.");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send("save", new FormData(event.currentTarget));
  }

  return <section className="guest-section guest-rsvp" aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`}>Parteciperai?</h2>
    {settings.deadline && <p>Rispondi entro il <time dateTime={settings.deadline}>{settings.deadline.split("-").reverse().join("/")}</time>.</p>}
    {demo && <p className="rsvp-demo-notice">Modalità demo. Usa dati fittizi: la risposta resta solo in questa scheda e non viene inviata.</p>}
    {open ? <>
      {saved ? <div className="rsvp-success">
        <div role="status" aria-live="polite">
          <span className="rsvp-success__mark"><Check size={24} aria-hidden="true" /></span>
          <p className="rsvp-success__title">{demo ? "Risposta di prova salvata" : "Grazie per la risposta"}</p>
          <p>{demo ? "Nessun dato inviato: la prova resta in questa scheda." : choice ? "La tua partecipazione è confermata." : "Abbiamo registrato che non potrai partecipare."}</p>
        </div>
        <button type="button" className="rsvp-text-button" onClick={edit}>Modifica questa risposta</button>
      </div> : <form className="rsvp-fields" onSubmit={submit}>
        <fieldset className="rsvp-options" disabled={busy}>
          <legend>La tua risposta</legend>
          <div className="rsvp-options__choices">
            {[true,false].map(attending => <label key={String(attending)}>
              <input type="radio" name={`${id}-participation`} value={attending ? "yes" : "no"} required
                checked={choice === attending} onChange={() => {setChoice(attending); update({ attending });}} />
              <span>{attending ? "Sì, ci sarò" : "No, non potrò"}</span>
            </label>)}
          </div>
        </fieldset>
        <label>Nome e cognome<input ref={nameField} required autoComplete={demo ? "off" : "name"} maxLength={90} disabled={busy} value={answer.name} onChange={event => update({ name:event.target.value })} /></label>
        {choice === true && <div className="rsvp-counts">
          <Counter label="Adulti" value={answer.adults} disabled={busy} change={adults => update({ adults })} />
          <Counter label="Bambini" value={answer.children} disabled={busy} change={children => update({ children })} />
        </div>}
        <label>Note facoltative<textarea maxLength={240} disabled={busy} value={answer.notes} onChange={event => update({ notes:event.target.value })} /></label>
        {!demo && <p className="rsvp-privacy">La risposta è visibile all’organizzatore. Non inserire dati sensibili nelle note.</p>}
        <div className="hidden" aria-hidden="true"><label>Sito web<input tabIndex={-1} name="website" autoComplete="off" /></label></div>
        <button className="rsvp-submit" disabled={busy} type="submit">{busy ? "Attendi un momento…" : activeKey ? "Salva la modifica" : "Invia la mia risposta"}</button>
        {message && <p role="alert" className="rsvp-feedback">{message}</p>}
      </form>}
      <details className="rsvp-manage" onToggle={event => {if (!event.currentTarget.open) {setRevealCode(false); setEntryCode(""); setManageMessage("");}}}>
        <summary>Codice personale e modifica da un altro dispositivo</summary>
        <div className="rsvp-manage__body">
          {demo ? <p>Il codice demo funziona solo in questa scheda.</p>
            : <p>Conserva il codice in privato. Su un altro dispositivo apri lo stesso invito e inseriscilo qui sotto.</p>}
          {rememberedKey && <>
            <button type="button" className="rsvp-text-button" aria-expanded={revealCode} onClick={() => setRevealCode(value => !value)}>
              {revealCode ? "Nascondi il mio codice" : "Mostra il mio codice"}
            </button>
            {revealCode && <div className="rsvp-code">
              <label>Il mio codice personale<input ref={codeField} readOnly autoComplete="off" spellCheck={false} value={rememberedKey} /></label>
              <button type="button" className="rsvp-text-button" onClick={() => void copyCode()}>Copia il codice</button>
            </div>}
          </>}
          <div className="rsvp-code">
            <label>Inserisci il codice personale<input autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={60}
              disabled={busy} value={entryCode} onChange={event => {setEntryCode(event.target.value); setManageMessage("");}} /></label>
            <button type="button" className="rsvp-text-button" disabled={busy || !entryCode.trim()} onClick={() => void send("load")}>Carica la mia risposta</button>
          </div>
          <p role="status">{manageMessage}</p>
        </div>
      </details>
    </> : <p>La raccolta online delle risposte è chiusa.</p>}
    {whatsappUrl && <a className="guest-action" href={whatsappUrl} target="_blank" rel="noreferrer">Rispondi su WhatsApp</a>}
  </section>;
}
