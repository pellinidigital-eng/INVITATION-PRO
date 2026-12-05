const assert = require("node:assert/strict");
const { chromium, webkit, devices } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const engine = process.env.INVITATION_BROWSER || "chromium";
const origin = process.env.INVITATION_TEST_URL || "http://127.0.0.1:3334";
const artwork = "svg[data-baptism-emblem]";
async function emblemVisible(locator) {
  await locator.waitFor({state:"visible"});
  assert.ok(await locator.evaluate(el => el.viewBox.baseVal.width === 360 && el.querySelector("path")?.getTotalLength() > 0));
}
async function fit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const rect = await page.locator(".ceremony-screen").boundingBox();
  const view = await page.evaluate(() => ({width:innerWidth,height:innerHeight}));
  assert.ok(Math.abs(rect.width - view.width) <= 1 && Math.abs(rect.height - view.height) <= 1);
}
(async () => {
  const browser = engine === "webkit" ? await webkit.launch() : await chromium.launch({
    executablePath: process.env.INVITATION_CHROMIUM || undefined,
    args:["--no-sandbox", "--disable-dev-shm-usage"]
  });
  try {
    for (const [width, height] of [[320,650],[390,844],[1440,900]]) {
      const touch=width < 700;
      const specs=touch ? devices["iPhone 13"] : {};
      const page=await browser.newPage({...specs, defaultBrowserType:engine, viewport:{width,height}, reducedMotion:width===320 ? "reduce" : "no-preference"});
      await page.goto(origin+"/demo/battesimo-ludovica");
      await page.getByRole("button",{name:"Apri l’invito"}).waitFor();
      await fit(page);
      assert.equal(await page.locator(".ceremony-screen").getAttribute("data-envelope-color"),"#9db8a9");
      assert.equal(await page.locator("[data-invitation-seal]").getAttribute("data-seal-color"),"#685033");
      assert.equal(await page.locator(".ceremony-screen").getAttribute("data-ceremony-motif"),"baptism-water");
      await emblemVisible(page.locator(`[data-ceremony-motif] ${artwork}`).first());
      const box = await page.locator("[data-invitation-seal]").boundingBox();
      if(width===390 && process.env.SCREENSHOT_DIR) await page.screenshot({path:process.env.SCREENSHOT_DIR+"/Battesimo-busta.png"});
      if(touch) await page.touchscreen.tap(box.x+box.width/2, box.y+box.height/2);
      else await page.getByRole("button",{name:"Apri l’invito"}).press("Enter");
      await page.getByRole("heading",{name:"Ludovica",exact:true}).waitFor({timeout:15000});
      const guest=page.locator('article[data-event-motif="baptism-water"]');
      await emblemVisible(guest.locator(artwork).first());
      assert.match(await guest.innerText(),/Santa Maria in Trastevere/);
      assert.match(await guest.innerText(),/7 giugno 2027/i);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if(width===390 && process.env.SCREENSHOT_DIR) await page.screenshot({path:process.env.SCREENSHOT_DIR+"/Battesimo-invito.png"});
      await page.goto(origin+"/demo/mario-giulia");
      await page.getByRole("button",{name:"Apri l’invito"}).waitFor();
      assert.equal(await page.locator(".ceremony-screen").getAttribute("data-ceremony-motif"),"botanical");
      assert.equal(await page.locator(artwork).count(),0);
      await page.close();
      console.log(`PASS ${engine} ${width}px: aperture, distinct artwork, date and place; Wedding remains botanical`);
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err); process.exitCode=1;});
