"use client";

import { useEffect, useState, type FormEvent } from "react";
import { shareCodePattern } from "@/lib/share";
import { emptyRsvp, rsvpCsv, type RsvpAnswer, type RsvpSettings } from "@/lib/rsvp-values";

export function OrganizerRsvp({ code, nextEnabled, onNextEnabled }: { code?:string; nextEnabled:boolean; onNextEnabled:(enabled:boolean)=>void }) {
  const [selected,setSelected] = useState("");
  const [input,setInput] = useState("");
  const active = selected || code;
  const [invalid,setInvalid] = useState(false);
  return <section className="space-y-3 rounded-[26px] border border-black/10 bg-white p-4" aria-label="Gestione risposte">
    <h2 className="font-semibold">Conferme di partecipazione</h2>
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={nextEnabled}
      onChange={event => onNextEnabled(event.target.checked)} /> Attiva RSVP sui nuovi link brevi</label>
    {active ? <RsvpPanel key={active} code={active} /> : <p className="text-sm">Genera un link breve per raccogliere e gestire le risposte. Il link testuale non raccoglie conferme.</p>}
    <details className="text-sm">
      <summary>Gestisci le risposte di un altro link</summary>
      <form className="rsvp-fields" onSubmit={event => {
        event.preventDefault();
        const value = input.trim().match(/(?:^|\/i\/)([A-Za-z0-9_-]{16})\/?$/)?.[1];
        if (value && shareCodePattern.test(value)) { setSelected(value); setInvalid(false); }
        else setInvalid(true);
      }}>
        <label>Link breve o codice invito<input value={input} onChange={event => setInput(event.target.value)} required maxLength={240} /></label>
        {invalid && <p role="status">Inserisci un link breve di Invitation PRO o il relativo codice.</p>}
        <button className="min-h-11 underline" type="submit">Carica invito</button>
        {selected && <button className="min-h-11 underline" type="button" onClick={() => setSelected("")}>Torna al link corrente</button>}
      </form>
    </details>
  </section>;
}

function RsvpPanel({ code }: { code:string }) {
  const [settings,setSettings] = useState(emptyRsvp);
  const [answers,setAnswers] = useState<RsvpAnswer[]>([]);
  const [ready,setReady] = useState(false);
  const [busy,setBusy] = useState(false);
  const [erase,setErase] = useState(false);
  const [message,setMessage] = useState("");
  const endpoint = `/api/rsvp/${code}/organizer`;

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint,{ signal:controller.signal, cache:"no-store" }).then(async response => {
      const value = await response.json();
      if (!response.ok) throw new Error(value.error);
      setSettings(value.settings);
      setAnswers(value.answers);
      setReady(true);
    }).catch(error => {
      if (!controller.signal.aborted) setMessage(error.message);
    });
    return () => controller.abort();
  },[endpoint]);

  function update(patch: Partial<RsvpSettings>) { setSettings(current => ({ ...current, ...patch })); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch(endpoint,{
        method:"PUT", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ settings,erase })
      });
      const value = await response.json();
      if (!response.ok) throw new Error(value.error);
      setSettings(value.settings);
      setAnswers(value.answers);
      setErase(false);
      setMessage("Impostazioni salvate sul link corrente.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Salvataggio non riuscito.");
    } finally { setBusy(false); }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([rsvpCsv(answers)],{ type:"text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "risposte-invito.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  const participants = answers.reduce((total,row) => total + row.adults + row.children,0);
  return <>
    {ready && <>
      <p className="text-sm">Le impostazioni valgono per il link /i/{code}.</p>
      <form className="rsvp-fields text-sm" onSubmit={submit}>
        <label><input type="checkbox" checked={settings.enabled} onChange={event => update({ enabled:event.target.checked })} /> Accetta risposte dagli invitati</label>
        <label>Data limite<input type="date" value={settings.deadline} onChange={event => update({ deadline:event.target.value })} /></label>
        <label>Totale invitati previsto<input type="number" min={0} max={10000} value={settings.invited ?? ""} onChange={event => update({ invited:event.target.value ? Number(event.target.value) : undefined })} /></label>
        {answers.length > 0 && <label><input type="checkbox" checked={erase} onChange={event => setErase(event.target.checked)} /> Cancella tutte le risposte al salvataggio</label>}
        <button className="min-h-11 rounded-lg bg-black px-3 text-white" disabled={busy}>Salva impostazioni RSVP</button>
      </form>
      <p className="text-sm">Invitati previsti {settings.invited ?? "—"} · Risposte {answers.length} · Partecipanti {participants}</p>
      {answers.length > 0 && <>
        <button type="button" className="min-h-11 text-sm underline" onClick={download}>Esporta CSV</button>
        <ul className="space-y-2 break-words text-sm">
          {answers.map((answer,index) => <li key={index} className="border-t border-black/10 pt-2">
            <strong>{answer.name}</strong> · {answer.attending ? `${answer.adults} adulti, ${answer.children} bambini` : "Partecipazione rifiutata"}
            {answer.notes && <p>{answer.notes}</p>}
          </li>)}
        </ul>
      </>}
    </>}
    <p role="status" className="text-sm">{message}</p>
  </>;
}
