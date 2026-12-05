const assert = require("node:assert/strict");
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.INVITATION_TEST_URL || "http://127.0.0.1:3336";
(async () => {
  const b = await chromium.launch({executablePath:process.env.INVITATION_CHROMIUM || undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
  try {
    const context = await b.newContext({...devices["iPhone 13"],defaultBrowserType:"chromium",reducedMotion:"reduce"});
    const p = await context.newPage();
    let demoRequests = 0;
    await p.route("**/api/rsvp/**",async route=>{demoRequests++; await route.abort();});
    await p.goto(origin+"/demo/conferme-rsvp");
    const links = await p.locator("main li a").evaluateAll(els=>els.map(el=>el.href));
    assert.equal(links.length,7);
    links.push(origin+"/demo/mario-giulia-foto",origin+"/demo/compleanno-variante-cremisi");
    async function open(url) {
      assert.equal((await p.goto(url)).status(),200);
      const envelope=p.getByRole("button",{name:"Apri l’invito"});
      if(await envelope.count()) await envelope.tap();
      else {
        const balloon=p.getByRole("button",{name:/Fai scoppiare il palloncino/});
        if(await balloon.count()) await balloon.first().tap();
      }
      const form=p.locator(".guest-rsvp");
      await form.getByRole("heading",{name:"Parteciperai?"}).waitFor();
      assert.match(await form.innerText(),/Modalità demo/);
      assert.equal(await form.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector(".guest-farewell")) & Node.DOCUMENT_POSITION_FOLLOWING)),true);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
      return form;
    }
    for (const [i,url] of links.entries()) {
      const form=await open(url);
      await form.getByLabel("Nome e cognome").fill("Ospite di prova "+i);
      if(i % 2) await form.getByLabel("Partecipazione").selectOption("no");
      else await form.getByLabel("Adulti").fill("2");
      await form.getByRole("button",{name:"Invia risposta"}).tap();
      await form.getByText("Risposta di prova salvata solo in questa scheda.").waitFor();
      const code=await form.getByLabel("Codice personale").inputValue();
      assert.match(code,/^[a-f0-9]{48}$/);
      if(i===2) {
        const reopened=await open(url);
        await reopened.getByText("Modifica una risposta già inviata").click();
        await reopened.getByLabel("Codice personale").fill(code);
        await reopened.getByRole("button",{name:"Carica risposta"}).click();
        await reopened.getByText("Risposta di prova caricata.").waitFor();
        assert.equal(await reopened.getByLabel("Adulti").inputValue(),"2");
      }
      console.log("PASS",new URL(url).pathname);
    }
    assert.equal(demoRequests,0,"Demo contacted the real service");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
