const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require('playwright');

const origin = process.env.INVITATION_TEST_URL || 'http://127.0.0.1:3309';
const screenshots = process.env.INVITATION_SCREENSHOTS;
const axe = process.env.INVITATION_AXE;

function legacy(invitation) {
  const data = Buffer.from(JSON.stringify(invitation)).toString('base64url');
  return `${origin}/invite/local-test?p=premium&d=${data}`;
}

async function open(page) {
  await page.getByRole('button', { name: /Apri l.invito/i }).click();
  await page.getByRole('heading', { name: 'Mario & Giulia', exact: true }).waitFor();
}

async function capture(page, name) {
  if (!screenshots) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path:join(screenshots, `${name}.png`), fullPage:true, animations:'disabled'});
}

async function main() {
  if (screenshots) await mkdir(screenshots, {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.INVITATION_CHROMIUM || '/usr/bin/chromium', args:['--no-sandbox']});
  try {
    for (const width of [320, 360, 390, 430, 1280]) {
      const page = await browser.newPage({viewport:{width,height:900}, reducedMotion:'reduce'});
      await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
      for (const withPhotos of [false, true]) {
        const sample = withPhotos ? 'foto' : 'carta';
        assert.equal((await page.goto(`${origin}/demo/mario-giulia${withPhotos ? '-foto' : ''}`)).status(), 200);
        if (!withPhotos) await capture(page, `busta-${width}`);
        await open(page);
        assert.equal(await page.locator('[data-guest-location]').count(), 1);
        assert.equal(await page.getByText('Villa Aurelia, Roma', {exact:true}).count(), 1);
        assert.ok(await page.locator('.guest-detail--when').getByRole('button',{name:'Scarica per il calendario'}).isVisible());
        assert.equal(await page.locator('.guest-cover').count(), Number(withPhotos));
        if (withPhotos) {
          const photo = page.getByRole('button', { name: 'Apri foto di copertina' });
          assert.ok(await photo.locator('img').evaluate(async image => { await image.decode(); return image.naturalWidth > 100; }));
          await photo.click();
          assert.ok(await page.getByRole('dialog').isVisible());
          await page.getByRole('button', { name: 'Chiudi foto' }).click();
          await page.getByRole('button', { name: 'Apri foto 2' }).click();
          const detail = page.getByRole('dialog');
          assert.ok(await detail.locator('img').evaluate(async image => { await image.decode(); return image.naturalWidth > 100; }));
          await detail.getByRole('button', { name: 'Chiudi foto' }).click();
        }
        assert.equal(await page.locator('iframe').count(), 0);
        assert.ok(await page.locator('.guest-farewell').getByText('Mario & Giulia', {exact:true}).isVisible());
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await capture(page, `${sample}-${width}`);
        if (width === 390 && axe) {
          await page.addScriptTag({path:axe});
          const issues = await page.evaluate(async () => (await window.axe.run('main', {runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa']})).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
          assert.deepEqual(issues, [], sample);
        }
      }
      await page.close();
      console.log(`PASS ${width}px: demo carta, demo foto e dettagli`);
    }
    const categories = [
      ['matrimonio','lumiere','Partecipazione di nozze','botanical'], ['compleanno','playful','Una festa di compleanno','confetti'],
      ['battesimo','botanica','Celebrazione del battesimo','botanical'], ['comunione','spighe','Prima Comunione','botanical'],
      ['baby-shower','arcobaleno','Baby shower','starlight'], ['baby-shower','mongolfiera-rosa-celeste','Gender reveal','starlight'],
      ['laurea','lumiere','Festa di laurea','geometric'], ['anniversario','ulivo','Festa di anniversario','botanical'],
      ['business','executive','Invito all’evento','geometric']
    ];
    const themed = await browser.newPage({viewport:{width:390,height:900}, reducedMotion:'reduce'});
    for (const [eventType,template,label,motif] of categories) {
      await themed.goto(legacy({names:'Sofia & Luca',eventType,template,font:'Coordinato all’evento',opening:'direct'}));
      await themed.getByText(label,{exact:true}).waitFor();
      assert.equal(await themed.locator('article').getAttribute('data-event-motif'), motif);
    }
    await themed.goto(legacy({names:'Sofia & Luca',font:'DM Sans',opening:'direct'}));
    assert.match(await themed.locator('h1').evaluate(el => getComputedStyle(el).fontFamily), /DM Sans/);
    console.log('PASS nine event directions and explicit font choice');
    for (const zone of ['America/Los_Angeles','Asia/Tokyo']) {
      const page = await browser.newPage({timezoneId:zone,reducedMotion:'reduce'});
      await page.clock.setFixedTime(new Date('2027-07-08T14:00:00Z'));
      await page.goto(legacy({names:'Sofia & Luca',date:'2027-07-08',time:'17:30',opening:'direct'}));
      const countdown = page.locator('[data-guest-countdown] dd');
      await countdown.first().waitFor();
      assert.deepEqual(await countdown.allTextContents(), ['00','01','30','00']);
      await page.close();
    }
    console.log('PASS Rome countdown independent of guest timezone in summer');
    const ceremony = await browser.newPage({viewport:{width:390,height:900}, reducedMotion:'no-preference'});
    const duration = [];
    for (const speed of ['rapida','elegante','cinematografica']) {
      await ceremony.goto(legacy({names:'Sofia & Luca',opening:'envelope',openingSpeed:speed,sealColor:'#2b4d57',date:'2027-07-08'}));
      assert.equal(await ceremony.locator('[data-opening-speed]').getAttribute('data-opening-speed'),speed);
      assert.equal(await ceremony.locator('[data-invitation-seal]').getAttribute('data-seal-color'),'#2b4d57');
      const started = Date.now();
      await ceremony.getByRole('button',{name:/Apri l.invito/i}).click();
      await ceremony.getByRole('heading',{name:'Sofia & Luca',exact:true}).waitFor();
      duration.push(Date.now()-started);
    }
    assert.ok(duration[0] < duration[1] && duration[1] < duration[2]);
    await ceremony.goto(legacy({names:'Sofia & Luca',opening:'envelope'}));
    await ceremony.getByRole('button',{name:/Apri l.invito/i}).click();
    await ceremony.getByRole('button',{name:'Vai all’invito'}).click();
    await ceremony.getByRole('heading',{name:'Sofia & Luca',exact:true}).waitFor();
    console.log(`PASS three envelope paces and skip (${duration.join('/')} ms to heading)`);

  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
