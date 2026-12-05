const assert = require("node:assert/strict");
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const origin = process.env.INVITATION_TEST_URL || "http://127.0.0.1:3336";
const shots = process.env.SCREENSHOT_DIR;
(async () => {
  const b = await chromium.launch({executablePath:process.env.INVITATION_CHROMIUM || undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
  try {
    for (const [width,height] of [[320,680],[390,844],[1440,900]]) {
      const touch=width<700;
      const p=await b.newPage({...touch?devices["iPhone 13"]:{},defaultBrowserType:"chromium",viewport:{width,height},reducedMotion:width===320 ? "reduce":"no-preference"});
      let writes=0;
      await p.route("**/api/rsvp/**",async route=>{writes++; await route.abort();});
      assert.equal((await p.goto(origin+"/demo/comunione-andrea")).status(),200);
      const shell=p.locator('.ceremony-screen[data-ceremony-motif="communion-wheat"]');
      const trigger=shell.getByRole("button",{name:"Apri l’invito"});
      await trigger.waitFor();
      const bounds=await shell.boundingBox();
      const viewport=await p.evaluate(()=>({w:innerWidth,h:innerHeight}));
      assert.ok(Math.abs(bounds.width-viewport.w)<=1 && Math.abs(bounds.height-viewport.h)<=1);
      assert.equal(await shell.locator(".ceremony-fold [data-communion-emblem]").count(),4);
      assert.equal(await shell.getAttribute("data-envelope-color"),"#ecdfbe");
      if(width===390) {
        if(shots) await p.screenshot({path:shots+"/communion-envelope.png"});
        await p.evaluate(()=>{
          const shell=document.querySelector(".ceremony-screen");
          window.communionStages=[];
          new MutationObserver(()=>window.communionStages.push(shell.dataset.ceremonyStage))
            .observe(shell,{attributes:true,attributeFilter:["data-ceremony-stage"]});
        });
      }
      if(touch) {
        const target=await shell.locator("[data-invitation-seal]").boundingBox();
        await p.touchscreen.tap(target.x+target.width/2,target.y+target.height/2);
      } else await trigger.press("Enter");
      if(width===390) {
        await p.locator('[data-ceremony-stage="date"]').waitFor({timeout:11000});
        if(shots) await p.screenshot({path:shots+"/communion-date.png"});
      }
      await p.getByRole("heading",{name:"Andrea",exact:true}).waitFor({timeout:15000});
      if(width===390) assert.deepEqual(await p.evaluate(()=>window.communionStages),["date","names"]);
      const guest=p.locator('article[data-event-motif="communion-wheat"]');
      if(shots && width===390) {await p.evaluate(()=>window.scrollTo(0,0)); await p.screenshot({path:shots+"/communion-guest.png"});}
      assert.equal(await guest.locator('.guest-front [data-communion-emblem]').count(),1);
      assert.match(await guest.innerText(),/Chiesa di San Luca/);
      const rsvp=guest.locator(".guest-rsvp");
      assert.ok(await rsvp.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector(".guest-farewell")) & Node.DOCUMENT_POSITION_FOLLOWING)));
      await rsvp.getByRole("radio",{name:"Sì, ci sarò"}).check();
      await rsvp.getByLabel("Nome e cognome").fill("Nome di prova");
      await rsvp.getByRole("button",{name:"Aumenta adulti"}).click();
      assert.equal(await rsvp.getByLabel("Numero adulti").innerText(),"2");
      await rsvp.getByRole("button",{name:"Invia la mia risposta"}).click();
      await rsvp.getByText("Risposta di prova salvata",{exact:true}).waitFor();
      assert.equal(await rsvp.getByLabel("Il mio codice personale").count(),0);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
      assert.equal(writes,0);
      for(const [path,motif] of [["mario-giulia","botanical"],["battesimo-ludovica","baptism-water"]]) {
        await p.goto(origin+"/demo/"+path);
        await p.locator(`[data-ceremony-motif="${motif}"]`).waitFor();
        assert.equal(await p.locator("[data-communion-emblem]").count(),0);
      }
      await p.close();
      console.log("PASS Communion",width,"px; Wedding/Baptism preserved");
    }
  } finally {await b.close();}
})().catch(err=>{console.error(err); process.exitCode=1;});
