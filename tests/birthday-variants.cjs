const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit, devices } = require('playwright');

const origin = process.env.INVITATION_TEST_URL || 'http://127.0.0.1:3322';
const engine = process.env.INVITATION_BROWSER || 'chromium';
const screenshots = process.env.BIRTHDAY_VARIANT_SCREENSHOTS;
const variants = [
  'cremisi', 'smeraldo', 'tuono', 'aviazione', 'mezzanotte', 'biblioteca', 'fondale', 'aurora',
  'lanterne', 'ghiaccio', 'inverno', 'bianconera', 'nerazzurra', 'rossonera', 'azzurra', 'giallorossa'
];
const venues = [
  'variante-cremisi', 'variante-smeraldo', 'variante-tuono', 'variante-aviazione', 'variante-mezzanotte',
  'variante-biblioteca', 'variante-fondale', 'variante-aurora', 'variante-lanterne', 'variante-ghiaccio',
  'variante-inverno', 'calcio-juventus', 'calcio-inter', 'calcio-milan', 'calcio-napoli', 'calcio-roma'
];

async function run() {
  const browser = engine === 'webkit' ? await webkit.launch() :
    await chromium.launch({ executablePath: process.env.INVITATION_CHROMIUM || undefined, args: ['--no-sandbox'] });
  const device = { ...devices['iPhone 13'], defaultBrowserType:engine, deviceScaleFactor:1 };
  try {
    if (screenshots) await mkdir(screenshots, { recursive:true });
    const page = await browser.newPage({ ...device, reducedMotion:'reduce' });
    await page.goto(`${origin}/demo/varianti-compleanno`);
    const links = await page.locator('main a[href^="/demo/compleanno-"]').evaluateAll((anchors) => anchors.map((link) => link.getAttribute('href')));
    assert.deepEqual(links, venues.map((venue) => `/demo/compleanno-${venue}`));
    await page.evaluate(() => Promise.all(Array.from(document.querySelectorAll('main img'), (image) => {
      image.loading = 'eager';
      return image.decode();
    })));
    if (screenshots) await page.screenshot({path:join(screenshots,'catalogo.png'), fullPage:true});

    for (const [index, variant] of variants.entries()) {
      const expected = `/demo/birthday-variant-${variant}.webp`;
      const path = links[index];
      assert.equal((await page.goto(origin + path)).status(), 200, path);
      const opening = page.locator('.bday-opening');
      await opening.waitFor();
      assert.equal(await opening.getAttribute('data-birthday-variant'), variant);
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
      const art = page.locator('.bday-cover-art');
      assert.equal(await art.getAttribute('src'), expected);
      await art.evaluate((image) => image.decode());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (screenshots) await page.screenshot({path:join(screenshots,`invito-${variant}.png`)});
      console.log(`PASS ${engine}: ${path}, touchscreen, opening and cover artwork, viewport`);
    }
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
