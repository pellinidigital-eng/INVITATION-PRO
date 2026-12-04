const assert = require('node:assert/strict');
const { chromium, webkit, devices } = require('playwright');

const origin = process.env.INVITATION_TEST_URL || 'http://127.0.0.1:3322';
const engine = process.env.INVITATION_BROWSER || 'chromium';

function invitation(openingSpeed = 'elegante') {
  const data = Buffer.from(JSON.stringify({
    names:'Sofia & Luca', opening:'envelope', openingSpeed, sealColor:'#2b4d57',
    sealMonogram:'asl', date:'2027-07-08'
  })).toString('base64url');
  return `${origin}/invite/local-test?p=premium&d=${data}`;
}

async function tapSeal(page) {
  const seal = page.locator('[data-invitation-seal]');
  const bounds = await seal.boundingBox();
  const point = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
  assert.equal(await page.evaluate(([x,y]) => document.elementFromPoint(x,y)?.closest('button')?.getAttribute('aria-label'), point), 'Apri l’invito');
  await page.touchscreen.tap(...point);
}

async function expectGuest(page, timeout = 13000) {
  const title = page.getByRole('heading', {name:'Sofia & Luca',exact:true});
  await title.waitFor({timeout});
  assert.equal(await page.locator('.ceremony-screen').count(), 0);
  assert.ok(await title.evaluate(node => Number(getComputedStyle(node.parentElement).opacity) > 0));
}

async function main() {
  const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({
    executablePath: process.env.INVITATION_CHROMIUM || undefined, args:['--no-sandbox']
  });
  try {
    const mobile = devices['iPhone 13'];
    const page = await browser.newPage({...mobile, defaultBrowserType:engine, reducedMotion:'no-preference'});
    await page.goto(invitation('rapida'));
    await page.getByRole('button',{name:'Apri l’invito'}).waitFor();
    assert.equal(await page.locator('[data-invitation-seal]').innerText(), 'ASL');
    assert.equal(await page.locator('[data-invitation-seal]').getAttribute('data-seal-color'), '#2b4d57');
    const screen = await page.locator('.ceremony-screen').boundingBox();
    const viewport = await page.evaluate(() => ({width:innerWidth,height:innerHeight}));
    assert.ok(Math.abs(screen.width - viewport.width) <= 1, JSON.stringify({screen,viewport}));
    assert.ok(Math.abs((await page.evaluate(() => document.documentElement.scrollHeight)) - viewport.height) <= 1);
    assert.ok(Math.abs(screen.height - viewport.height) <= 1, JSON.stringify({screen,viewport}));
    const date = page.locator('[data-opening-card="date"]');
    const names = page.locator('[data-opening-card="names"]');
    assert.match(await date.innerText(), /8 luglio 2027/);
    assert.equal(await names.getByText('Sofia & Luca',{exact:true}).count(),1);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), false);
    // Observe the stages in the page itself, even if the CI client is descheduled between polls.
    await page.evaluate(() => {
      const frame = document.querySelector('.ceremony-screen');
      const card = frame.querySelector('.ceremony-card');
      const date = frame.querySelector('[data-opening-card="date"]');
      const names = frame.querySelector('[data-opening-card="names"]');
      window.ceremonyTestStages = [];
      function poll() {
        if (!frame.isConnected) return;
        if (frame.dataset.ceremonyOpening === 'true') {
          const stage = Number(getComputedStyle(date).opacity) > 0.85 ? 'date'
            : Number(getComputedStyle(names).opacity) > 0.85 ? 'names' : '';
          if (stage && !window.ceremonyTestStages.some(entry => entry.stage === stage)) {
            window.ceremonyTestStages.push({stage,width:card.getBoundingClientRect().width,height:card.getBoundingClientRect().height});
          }
        }
        requestAnimationFrame(poll);
      }
      requestAnimationFrame(poll);
    });
    await tapSeal(page);
    await expectGuest(page);
    const stages = await page.evaluate(() => window.ceremonyTestStages);
    assert.deepEqual(stages.map(({stage}) => stage), ['date','names']);
    for (const {width,height} of stages) assert.ok(Math.abs(width - screen.width) <= 1 && Math.abs(height - screen.height) <= 1, JSON.stringify({width,height,screen}));
    console.log(`PASS ${engine}: seal tap, full viewport, date and names, automatic entry`);

    await page.goto(invitation('cinematografica'));
    const bounds = await page.getByRole('button',{name:'Apri l’invito'}).boundingBox();
    await page.touchscreen.tap(bounds.x+18,bounds.y+bounds.height*0.25);
    await page.getByRole('button',{name:'Vai all’invito'}).tap();
    await expectGuest(page, 1800);
    console.log(`PASS ${engine}: envelope corner tap and native skip`);

    await page.goto(invitation());
    await page.getByRole('button',{name:'Apri l’invito'}).press('Enter');
    await page.getByRole('button',{name:'Vai all’invito'}).waitFor();
    await page.emulateMedia({reducedMotion:'reduce'});
    await expectGuest(page, 2000);
    await page.goto(invitation());
    await tapSeal(page);
    await expectGuest(page, 1200);
    console.log(`PASS ${engine}: keyboard and reduced motion before/during activation`);

    const inApp = await browser.newPage({
      ...mobile, defaultBrowserType:engine, userAgent:`${mobile.userAgent} WhatsApp/2.26`, reducedMotion:'reduce'
    });
    await inApp.goto(invitation());
    await inApp.setViewportSize({width:430,height:700});
    const resized = await inApp.locator('.ceremony-screen').boundingBox();
    assert.equal(Math.round(resized.width), 430);
    assert.equal(Math.round(resized.height), 700);
    await tapSeal(inApp);
    await expectGuest(inApp, 1600);
    console.log(`PASS ${engine}: shared link under WhatsApp user-agent emulation and resized viewport`);

    const interrupted = await browser.newPage({...mobile, defaultBrowserType:engine, reducedMotion:'no-preference'});
    await interrupted.goto(invitation('rapida'));
    await interrupted.addStyleTag({content:'*, *::before, *::after { animation-play-state:paused !important; transition-duration:0s !important; }'});
    await tapSeal(interrupted);
    await expectGuest(interrupted, 8500);
    console.log(`PASS ${engine}: reaches the invitation even when animation never completes`);
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
