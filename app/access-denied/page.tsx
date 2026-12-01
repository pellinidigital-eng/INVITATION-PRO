export const metadata = { title: "Accesso richiesto", robots: { index: false, follow: false } };

export default function AccessDeniedPage() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="text-3xl font-semibold">Accesso a Invitation PRO</h1>
      <p>Apri lo strumento dall’area I miei tool di PelliniDigital dopo l’acquisto.</p>
      <p><a href="https://www.pellinidigital.it/i-miei-tool/">Vai a I miei tool</a></p>
        <p><a href="/demo/mario-giulia">Guarda la demo di Invitation PRO</a></p>
    </main>
  );
}
