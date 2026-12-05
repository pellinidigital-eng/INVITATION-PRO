"use client";

import { useState, type FormEvent } from "react";
import { acceptsResponses, type RsvpAnswer, type RsvpSettings } from "@/lib/rsvp-values";

const blank: RsvpAnswer = { name:"", attending:true, adults:1, children:0, notes:"" };
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), byte => byte.toString(16).padStart(2,"0")).join("");

export function GuestRsvp({ code, settings, whatsappUrl }: { code:string; settings:RsvpSettings; whatsappUrl?:string }) {
  const [answer,setAnswer] = useState(blank);
  const [key,setKey] = useState("");
  const [saved,setSaved] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const open = acceptsResponses(settings);

  function update(patch: Partial<RsvpAnswer>) {
    setAnswer(current => ({ ...current, ...patch }));
    setSaved(false);
  }

  async function send(action: "load" | "save", form?: FormData) {
    const secret = key.trim() || (action === "save" ? newKey() : "");
    if (!/^[a-f0-9]{48}$/.test(secret)) { setMessage("Inserisci il codice ricevuto dopo l’invio."); return; }
    setKey(secret);
    setBusy(true);
    setMessage("");
    try {
      const result = await fetch(`/api/rsvp/${code}`,{
        method:"POST", headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({ action,key:secret,answer,website:form?.get("website") })
      });
      const value = await result.json();
      if (!result.ok) throw new Error(value.error);
      if (action === "load") { setAnswer(value.answer); setSaved(false); }
      else { setSaved(true); setMessage("Risposta registrata. Conserva il codice per modificarla."); }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Impossibile completare la richiesta.");
    } finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send("save", new FormData(event.currentTarget));
  }

  return <section className="guest-section guest-rsvp" aria-labelledby="titolo-rsvp">
    <h2 id="titolo-rsvp">Parteciperai?</h2>
    {settings.deadline && <p>Rispondi entro il <time dateTime={settings.deadline}>{settings.deadline.split("-").reverse().join("/")}</time>.</p>}
    {open ? <>
      <p>I dati della risposta sono visibili all’organizzatore. Evita informazioni sensibili nelle note.</p>
      <form className="rsvp-fields" onSubmit={submit}>
        <label>Nome e cognome<input required autoComplete="name" maxLength={90} value={answer.name} onChange={event => update({ name:event.target.value })} /></label>
        <label>Partecipazione<select value={answer.attending ? "yes" : "no"} onChange={event => update({ attending:event.target.value === "yes" })}>
          <option value="yes">Parteciperò</option><option value="no">Non potrò partecipare</option>
        </select></label>
        {answer.attending && <div className="rsvp-counts">
          <label>Adulti<input type="number" min={0} max={25} required value={answer.adults} onChange={event => update({ adults:Number(event.target.value) })} /></label>
          <label>Bambini<input type="number" min={0} max={25} required value={answer.children} onChange={event => update({ children:Number(event.target.value) })} /></label>
        </div>}
        <label>Note facoltative<textarea maxLength={240} value={answer.notes} onChange={event => update({ notes:event.target.value })} /></label>
        <div className="hidden" aria-hidden="true"><label>Sito web<input tabIndex={-1} name="website" autoComplete="off" /></label></div>
        <button className="guest-action" disabled={busy || saved} type="submit">{key ? "Salva risposta" : "Invia risposta"}</button>
      </form>
      {saved && <label className="rsvp-code">Codice personale<input readOnly value={key} onFocus={event => event.currentTarget.select()} /></label>}
      {!saved && <details className="rsvp-code">
        <summary>Modifica una risposta già inviata</summary>
        <label>Codice personale<input autoComplete="off" maxLength={48} value={key} onChange={event => setKey(event.target.value)} /></label>
        <button type="button" className="guest-action" disabled={busy} onClick={() => void send("load")}>Carica risposta</button>
      </details>}
      <p role="status">{message}</p>
    </> : <p>La raccolta online delle risposte è chiusa.</p>}
    {whatsappUrl && <a className="guest-action" href={whatsappUrl} target="_blank" rel="noreferrer">Rispondi su WhatsApp</a>}
  </section>;
}
