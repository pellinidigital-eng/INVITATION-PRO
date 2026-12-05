const assert = require('node:assert/strict');
const { mkdir } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium, webkit, devices } = require('playwright');

const origin = process.env.INVITATION_TEST_URL || 'http://127.0.0.1:3322';
const engine = process.env.INVITATION_BROWSER || 'chromium';
const out = process.env.BIRTHDAY_SCREENSHOTS;
const themes = ['supereroi','principesse','calcio','dinosauri','unicorni','gaming','spazio','safari','corse','elegante','diciotto','adulti'];
const clubs = ['juventus','inter','milan','napoli','roma'];

function custom(additions = {}) {
  const data = Buffer.from(JSON.stringify({eventType:'compleanno',names:'Sofia',opening:'balloon',birthdayTheme:'adulti',birthdayAge:'100',balloonMode:'mixed',openingSpeed:'rapida',...additions})).toString('base64url');
  return `${origin}/invite/local-test?p=premium&d=${data}`;
}

async function run() {
  const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({executablePath:process.env.INVITATION_CHROMIUM || undefined,args:['--no-sandbox']});
  const device = {...devices['iPhone 13'], defaultBrowserType:engine,deviceScaleFactor:1};
  try {
    if (out) await mkdir(out,{recursive:true});
    const page = await browser.newPage({...device,reducedMotion:'reduce'});
    await page.goto(`${origin}/demo/compleanni`);
    assert.equal(await page.locator('main a[href*="/demo/compleanno-"]').count(),17);
    const colours = [];
    for (const slug of [...themes,...clubs.map(club=>`calcio-${club}`)]) {
      assert.equal((await page.goto(`${origin}/demo/compleanno-${slug}`)).status(), 200);
      const stage = page.locator('.bday-opening');
      await stage.waitFor();
      assert.ok(await stage.evaluate(el=>Math.abs(el.getBoundingClientRect().height - innerHeight) <= 1));
      if (slug.startsWith('calcio-')) colours.push(await stage.evaluate(el=>el.style.getPropertyValue('--bday-primary')));
      if (out) await page.screenshot({path:join(out,`apertura-${slug}.png`)});
      await page.getByRole('button',{name:/Fai scoppiare il palloncino/}).first().tap();
      await page.getByRole('heading',{name:'Sofia',exact:true}).waitFor();
      const image = page.locator('.bday-cover-art');
      await image.evaluate(async el=> {await el.decode(); if(el.naturalWidth===0) throw new Error('Empty theme cover');});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      if (out && ['supereroi','principesse','calcio','adulti'].includes(slug)) await page.screenshot({path:join(out,`invito-${slug}.png`),fullPage:true});
    }
    assert.equal(new Set(colours).size,5);
    console.log(`PASS ${engine}: all 17 demos, five distinct football palettes, source illustrations, reduced motion and responsive`);

    const live = await browser.newPage({...device,viewport:{width:320,height:690},reducedMotion:'no-preference'});
    await live.goto(custom());
    for (const index of [0,1,2]) {
      if(index) await live.goto(custom());
      const balloons = live.locator('.bday-balloon--digit');
      assert.deepEqual(await balloons.allTextContents(),['1','0','0']);
      const boxes = await balloons.evaluateAll(items=>items.map(item=>({left:item.getBoundingClientRect().left,right:item.getBoundingClientRect().right})));
      assert.ok(boxes[0].left>=0 && boxes[2].right<=320 && boxes[0].right<boxes[1].left+1);
      if(out && !index) await live.screenshot({path:join(out,'cento-320.png')});
      await balloons.nth(index).tap();
      await live.locator('[data-bday-opening="true"]').waitFor();
      await live.getByText('100 anni',{exact:true}).waitFor();
      await live.getByRole('heading',{name:'Sofia',exact:true}).waitFor();
    }
    console.log(`PASS ${engine}: 100 at 320px, every digit starts the coordination and reveals 100 anni`);

    await live.goto(custom({birthdayAge:'29',balloonNumber:'71',balloonMaterial:'glitter',balloonMode:'number',openingSpeed:'cinematografica'}));
    assert.deepEqual(await live.locator('.bday-balloon--digit').allTextContents(),['7','1']);
    assert.equal(await live.locator('.bday-balloons').getAttribute('data-balloon-material'),'glitter');
    await live.getByRole('button',{name:'Suono disattivato'}).click();
    assert.equal(await live.getByRole('button',{name:'Suono attivo'}).getAttribute('aria-pressed'),'true');
    await live.addStyleTag({content:'*, *::before, *::after {animation-play-state:paused !important}'});
    await live.locator('.bday-balloon--digit').last().tap();
    await live.getByRole('heading',{name:'Sofia',exact:true}).waitFor({timeout:9500});
    assert.equal(await live.getByText('29 anni',{exact:true}).count(),1);
    console.log(`PASS ${engine}: manual 71 differs from age 29, audio opt-in, finish with animations paused`);

    for(const material of ['metal','satin','pearl','glitter','clear']) {
      await page.goto(custom({balloonMode:'classic',balloonMaterial:material}));
      assert.equal(await page.locator('.bday-balloons').getAttribute('data-balloon-material'),material);
      assert.equal(await page.getByRole('button',{name:'Fai scoppiare il palloncino'}).count(),1);
    }
    await live.goto(custom({balloonMode:'classic'}));
    await live.getByRole('button',{name:'Fai scoppiare il palloncino'}).press('Enter');
    await live.getByRole('button',{name:'Vai all’invito'}).tap();
    await live.getByRole('heading',{name:'Sofia',exact:true}).waitFor({timeout:2300});
    console.log(`PASS ${engine}: five materials, classic mode, keyboard and skip`);
  } finally { await browser.close(); }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
