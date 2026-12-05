const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit, devices } = require('playwright');

const origin = process.env.INVITATION_TEST_URL || 'http://127.0.0.1:3322';
const engine = process.env.INVITATION_BROWSER || 'chromium';
const screenshots = process.env.BIRTHDAY_VARIANT_SCREENSHOTS;
const variants = [
  'squadra', 'ragnatela', 'pantera', 'cremisi', 'smeraldo', 'tuono', 'aviazione', 'corte', 'sorelle', 'mezzanotte', 'biblioteca', 'fondale', 'aurora',
  'lanterne', 'ghiaccio', 'inverno', 'bianconera', 'nerazzurra', 'rossonera', 'azzurra', 'giallorossa'
];
const clubs = { bianconera:"juventus", nerazzurra:"inter", rossonera:"milan", azzurra:"napoli", giallorossa:"roma" };
const artworks = { squadra:"cremisi", ragnatela:"aviazione", pantera:"tuono", corte:"mezzanotte", sorelle:"ghiaccio" };
const venues = variants.map(variant => clubs[variant] ? `calcio-${clubs[variant]}` : `variante-${variant}`);

async function run() {
  const browser = engine === 'webkit' ? await webkit.launch() :
    await chromium.launch({ executablePath: process.env.INVITATION_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const device = { ...devices['iPhone 13'], defaultBrowserType:engine, deviceScaleFactor:1 };
  try {
    if (screenshots) await mkdir(screenshots, { recursive:true });
    const page = await browser.newPage({ ...device, reducedMotion:'reduce' });
    await page.goto(`${origin}/demo/varianti-compleanno`);
    const links = await page.locator('[data-birthday-collection] a[href^="/demo/compleanno-"]').evaluateAll((anchors) => anchors.map((link) => link.getAttribute('href')));
    assert.deepEqual(links, venues.map((venue) => `/demo/compleanno-${venue}`));
    assert.equal(await page.locator('#classici a[href^="/demo/compleanno-"]').count(), 12);
    await page.evaluate(() => Promise.all(Array.from(document.querySelectorAll('main img'), (image) => {
      image.loading = 'eager';
      return image.decode();
    })));
    if (screenshots) await page.screenshot({path:join(screenshots,'catalogo.png'), fullPage:true});

    for (const [index, variant] of variants.entries()) {
      const expected = `/demo/birthday-variant-${artworks[variant] ?? variant}.webp`;
      const path = links[index];
      const picture = await page.request.get(origin + expected);
      assert.equal(picture.headers()['content-type'], 'image/webp');
      assert.ok((await picture.body()).length <= 150_000, `Artwork exceeds its size budget: ${expected}`);
      assert.equal((await page.goto(origin + path)).status(), 200, path);
      const opening = page.locator('.bday-opening');
      await opening.waitFor();
      assert.equal(await opening.getAttribute('data-birthday-variant'), variant);
      assert.ok(await opening.getAttribute('data-bday-stage-photo'));
      const isStadium = path.includes('calcio-');
      if (isStadium) {
        assert.deepEqual(await opening.locator('.bday-balloon--digit').allTextContents(), ['8']);
        assert.equal(await opening.locator('.bday-balloon--side:visible').count(), 0);
      }
      await opening.evaluate(async (element, expected) => {
        if (!getComputedStyle(element,'::before').backgroundImage.includes(expected)) throw new Error('Wrong opening artwork');
        const image = new Image();
        image.src = expected;
        await image.decode();
      }, expected);
      assert.ok(await opening.evaluate(element => Math.abs(element.getBoundingClientRect().height - innerHeight) <= 1));
      await page.evaluate(() => document.fonts.ready);
      if (screenshots) await page.screenshot({path:join(screenshots,`apertura-${variant}.png`)});
      await opening.getByRole('button',{name:/Fai scoppiare il palloncino/}).first().tap();
      await page.getByRole('heading',{name:'Sofia',exact:true}).waitFor();
      assert.equal(await page.locator('.guest-description').count(),0);
      const art = page.locator('.bday-cover-art');
      assert.equal(await art.getAttribute('src'), expected);
      await art.evaluate(async (image) => {
        await image.decode();
        if (image.naturalWidth < 480 || image.naturalHeight < 480) throw new Error('Artwork is below the demo resolution');
      });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (screenshots) await page.screenshot({path:join(screenshots,`invito-${variant}.png`)});
      console.log(`PASS ${engine}: ${path}, touchscreen, opening and cover artwork, viewport`);
    }

    const mixed = Buffer.from(JSON.stringify({
      eventType:'compleanno', names:'Sofia', opening:'balloon', birthdayTheme:'calcio',
      birthdayVariant:'bianconera', birthdayAge:'28', balloonMode:'mixed'
    })).toString('base64url');
    await page.goto(`${origin}/invite/local-test?p=premium&d=${mixed}`);
    const stadium = page.locator('.bday-opening[data-bday-stage-photo="stadium"]');
    assert.deepEqual(await stadium.locator('.bday-balloon--digit').allTextContents(), ['2','8']);
    assert.equal(await stadium.locator('.bday-balloon--side:visible').count(), 2);
    console.log(`PASS ${engine}: explicit mixed mode retains additional interactive-scene decorations`);

    const desktop = await browser.newPage({ viewport:{ width:1280, height:840 }, reducedMotion:"reduce" });
    for (const path of links) {
      assert.equal((await desktop.goto(origin + path)).status(),200,path);
      const stage = desktop.locator('.bday-opening');
      await stage.getByRole('button',{name:/Fai scoppiare il palloncino/}).first().click();
      await desktop.getByRole('heading',{name:'Sofia',exact:true}).waitFor();
      assert.ok(await desktop.evaluate(() => document.documentElement.scrollWidth <= innerWidth),path);
    }
    console.log(`PASS ${engine}: all ${links.length} desktop openings and invitation layouts`);
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
