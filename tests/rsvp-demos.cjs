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
      if(i === 2) await p.setViewportSize({width:320,height:680});
      else await p.setViewportSize({width:390,height:844});
      const form=await open(url);
      const yes=form.getByRole("radio",{name:"Sì, ci sarò"});
      const no=form.getByRole("radio",{name:"No, non potrò"});
      assert.equal(await yes.isChecked(),false);
      assert.equal(await no.isChecked(),false);
      await form.getByLabel("Nome e cognome").fill("Ospite di prova "+i);
      if(i % 2) {
        await no.check();
        assert.equal(await form.getByRole("button",{name:"Aumenta adulti"}).count(),0);
      } else {
        await yes.check();
        const plus=form.getByRole("button",{name:"Aumenta adulti"});
        assert.ok((await plus.boundingBox()).height >= 44 && (await plus.boundingBox()).width >= 44);
        await plus.tap();
        await form.getByRole("button",{name:"Aumenta bambini"}).tap();
        await form.getByRole("button",{name:"Diminuisci bambini"}).tap();
        assert.equal(await form.getByLabel("Numero adulti").innerText(),"2");
        assert.equal(await form.getByLabel("Numero bambini").innerText(),"0");
        assert.equal(await form.getByRole("button",{name:"Diminuisci bambini"}).isDisabled(),true);
      }
      const submit=form.getByRole("button",{name:"Invia la mia risposta"});
      assert.ok((await submit.boundingBox()).height >= 48);
      if(i===2 && process.env.SCREENSHOT_DIR) await form.screenshot({path:process.env.SCREENSHOT_DIR+"/rsvp-form.png"});
      await submit.tap();
      await form.getByText("Risposta di prova salvata",{exact:true}).waitFor();
      assert.equal(await form.getByLabel("Il mio codice personale").count(),0);
      if(i===2 && process.env.SCREENSHOT_DIR) await form.screenshot({path:process.env.SCREENSHOT_DIR+"/rsvp-conferma.png"});
      await form.getByText("Codice personale e modifica da un altro dispositivo",{exact:true}).click();
      assert.equal(await form.getByLabel("Il mio codice personale").count(),0);
      await form.getByRole("button",{name:"Mostra il mio codice"}).click();
      const code=await form.getByLabel("Il mio codice personale").inputValue();
      assert.match(code,/^[a-f0-9]{48}$/);
      await form.getByRole("button",{name:"Nascondi il mio codice"}).click();
      assert.equal(await form.getByLabel("Il mio codice personale").count(),0);
      if(i===2) {
        const reopened=await open(url);
        await reopened.getByText("Codice personale e modifica da un altro dispositivo",{exact:true}).click();
        await reopened.getByRole("button",{name:"Mostra il mio codice"}).click();
        assert.equal(await reopened.getByLabel("Il mio codice personale").inputValue(),code);
        await reopened.getByLabel("Inserisci il codice personale").fill(code);
        await reopened.getByRole("button",{name:"Carica la mia risposta"}).click();
        await reopened.getByText("Risposta caricata. Ora puoi modificarla e salvarla.").waitFor();
        assert.equal(await reopened.getByLabel("Numero adulti").innerText(),"2");
        await reopened.getByRole("radio",{name:"No, non potrò"}).check();
        await reopened.getByRole("button",{name:"Salva la modifica"}).click();
        await reopened.getByText("Risposta di prova salvata",{exact:true}).waitFor();
      }
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
      console.log("PASS",new URL(url).pathname);
    }
    const desktop = await b.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
    await desktop.goto(links[0]);
    await desktop.getByRole("button",{name:"Apri l’invito"}).press("Enter");
    await desktop.getByRole("radio",{name:"Sì, ci sarò"}).check();
    const desktopSubmit = desktop.getByRole("button",{name:"Invia la mia risposta"});
    assert.ok((await desktopSubmit.boundingBox()).height >= 48);
    assert.ok(await desktop.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    await desktop.close();
    assert.equal(demoRequests,0,"Demo contacted the real service");
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
