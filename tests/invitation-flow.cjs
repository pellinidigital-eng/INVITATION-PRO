// Run against a started Next.js server with Playwright available on NODE_PATH.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const root = process.env.INVITATION_TEST_URL || "http://127.0.0.1:3301";
const draftKey = "invitation-creator-pro:draft:v1";
const invitesKey = "invitation-creator-pro:v1";

const wp = process.env.INVITATION_WP_TEST_URL || "http://127.0.0.1:3012";
for (const origin of [root, wp]) {
  const url = new URL(origin);
  assert.ok(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname), "Tests require local fixtures.");
}

async function startPurchasedSession(page) {
  const user = process.env.INVITATION_WP_TEST_BUYER;
  const password = process.env.INVITATION_WP_TEST_PASS;
  assert.ok(user && password, "Set the paid WordPress fixture credentials.");
  await page.goto(`${wp}/wp-login.php`);
  await page.locator("#user_login").fill(user);
  await page.locator("#user_pass").fill(password);
  await Promise.all([page.waitForURL((url) => !url.pathname.endsWith("wp-login.php")), page.locator("#wp-submit").click()]);
  await page.goto(`${wp}/tool-access/invitation/`);
  assert.equal(new URL(page.url()).origin, root);
  assert.equal(new URL(page.url()).pathname, "/");
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.INVITATION_CHROMIUM || undefined,
    args: ["--no-sandbox"]
  });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    await context.route("**/*", (route) =>
      [root, wp].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort()
    );
    const studio = await context.newPage();
    await startPurchasedSession(studio);
    const guest = await browser.newContext();
    const anonymousStudio = await guest.request.get(`${root}/?p=premium`, {maxRedirects:0});
    assert.equal(anonymousStudio.status(), 307);
    assert.match(anonymousStudio.headers().location, /access-denied/);
    assert.equal((await guest.request.post(`${root}/api/share?p=premium`, { data: {plan:"premium"} })).status(), 401);
    assert.equal((await guest.request.get(`${root}/media/abcdefghijklmnop/image-0`)).status(), 404);
    await guest.close();
    await studio.getByText("Foto, video e musica", { exact: true }).click();
    const input = studio.getByLabel("Foto / immagini evento", { exact: true });
    await input.focus();
    assert.equal(await input.evaluate((element) => document.activeElement === element), true);
    const [chooser] = await Promise.all([studio.waitForEvent("filechooser"), studio.keyboard.press("Enter")]);
    assert.equal(chooser.isMultiple(), true);
    console.log("PASS: keyboard can focus the photo input and open its native file chooser");
    const photo = await studio.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = 2200;
      canvas.height = 1600;
      const ctx = canvas.getContext("2d");
      const data = ctx.createImageData(canvas.width, canvas.height);
      let seed = 7521;
      for (let index = 0; index < data.data.length; index += 4) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const randomByte = seed >>> 24;
        data.data[index] = randomByte;
        data.data[index + 1] = randomByte;
        data.data[index + 2] = randomByte;
        data.data[index + 3] = 220;
      }
      ctx.putImageData(data, 0, 0);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    const photoBytes = Buffer.from(photo, "base64");
    assert.ok(photoBytes.length > 2_700_000 && photoBytes.length < 8 * 1024 * 1024);
    await chooser.setFiles({
      name: "large-fixture.png", mimeType: "image/png", buffer: photoBytes
    });
    const remove = studio.getByRole("button", { name: "Rimuovi foto 1" });
    await remove.waitFor();
    const prepared = await remove.locator("..").locator("img").evaluate(async (img) => {
      await img.decode();
      return { width: img.naturalWidth, bytes: atob(img.src.split(",")[1]).length };
    });
    assert.ok(prepared.width <= 1600 && prepared.bytes <= 350_000, JSON.stringify(prepared));
    assert.ok(prepared.bytes < photoBytes.length);
    console.log(`PASS: local photo conversion reduces ${photoBytes.length} to ${prepared.bytes} bytes at ${prepared.width}px`);
    await remove.click();
    assert.equal(await remove.count(), 0);
    const names = studio.getByLabel("Nomi", { exact: true });
    await studio.getByRole("button", { name: "Genera invito", exact: true }).waitFor();
    await studio.waitForFunction(() => !Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent.includes("Genera invito")
    )?.disabled);
    assert.equal(await names.inputValue(), "");
    const description = studio.getByLabel("Descrizione", { exact:true });
    await description.fill("Descrizione personale conservata");
    await studio.getByText("Stile, colori e caratteri", { exact:true }).click();
    await studio.getByRole("button", {name:"cartoon", exact:true}).click();
    assert.equal(await description.inputValue(), "Descrizione personale conservata");
    console.log("PASS: new studio has blank names, style preserves authored description and URL does not grant access");
    const draftNames = "Anna Maria & Gian Luca";
    await names.clear();
    await names.pressSequentially(draftNames);
    assert.equal(await names.inputValue(), draftNames);
    await studio.waitForFunction(
      ([key, expected]) => JSON.parse(localStorage.getItem(key) || "null")?.names === expected,
      [draftKey, draftNames]
    );

    await studio.getByText("Anteprima compatta", { exact: true }).click();
    await studio.getByRole("heading", { name: draftNames, exact: true }).waitFor();
    assert.equal(await studio.locator("#invite-capture").count(), 1);
    assert.equal(await studio.getByRole("heading", { level: 1 }).count(), 1);
    assert.equal(await studio.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    console.log("PASS: spaced names and compact mobile preview");

    const [demo] = await Promise.all([
      studio.waitForEvent("popup"),
      studio.getByRole("link", { name: "Vedi una demo", exact: true }).click()
    ]);
    const opener = demo.getByRole("button", { name: /Apri l.invito/i });
    await opener.click();
    await demo.getByRole("heading", { name: "Mario & Giulia", exact: true }).waitFor();
    assert.equal(await demo.getByRole("link", { name: /Modifica invito/ }).count(), 0);
    assert.equal(await names.inputValue(), draftNames);
    assert.equal(await studio.evaluate((key) => JSON.parse(localStorage.getItem(key)).names, draftKey), draftNames);
    for (const [slug, button, heading] of [
      ["sofia-30", /Fai scoppiare il palloncino/i, "Sofia 30"],
      ["battesimo-ludovica", /Apri l.invito/i, "Ludovica"]
    ]) {
      assert.equal((await demo.goto(`${root}/demo/${slug}`)).status(), 200);
      await demo.getByRole("button", { name: button }).click();
      await demo.getByRole("heading", { name: heading, exact: true }).waitFor();
      assert.equal(await demo.getByRole("link", { name: /Modifica invito/ }).count(), 0);
    }
    const invalidDemo = await context.request.get(`${root}/demo/not-an-existing-example`);
    assert.equal(invalidDemo.status(), 404);
    console.log("PASS: demonstration opens separately and preserves editor draft");

    const slug = "invito-in-prova";
    const localImage = "data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22/%3E";
    await studio.evaluate(([draft, saved, itemSlug, image]) => {
      const item = JSON.parse(localStorage.getItem(draft));
      localStorage.setItem(saved, JSON.stringify([{
        ...item, slug: itemSlug, id: "smoke-id", images: [image], opening: "direct", visits: 0
      }]));
    }, [draftKey, invitesKey, slug, localImage]);

    const oldNames = "Maria Luisa & Paolo Antonio";
    const oldPayload = Buffer.from(JSON.stringify({ names: oldNames, opening: "direct" })).toString("base64url");
    const publicInvite = await context.newPage();
    await publicInvite.goto(`${root}/invite/${slug}?d=${oldPayload}&editor=1`);
    await publicInvite.getByRole("heading", { name: oldNames, exact: true }).waitFor();
    assert.equal(await publicInvite.getByRole("link", { name: /Modifica invito/ }).count(), 0);
    assert.equal(await publicInvite.locator("img").evaluateAll((items, image) =>
      items.some((item) => item.getAttribute("src") === image), localImage), false);
    assert.equal(await studio.evaluate((key) => JSON.parse(localStorage.getItem(key))[0].names, invitesKey), draftNames);
    assert.match(await publicInvite.locator('meta[property="og:title"]').getAttribute("content"), /Maria Luisa.*PelliniDigital/);
    assert.equal(await publicInvite.locator('meta[name="robots"]').getAttribute("content"), "noindex, nofollow");
    console.log("PASS: legacy public link leaves newer private edits and media untouched");

    await publicInvite.goto(`${root}/invite/${slug}?editor=1`);
    await publicInvite.getByRole("heading", { name: draftNames, exact: true }).waitFor();
    await publicInvite.getByRole("link", { name: /Modifica invito/ }).waitFor();
    const mail = new URL(await publicInvite.getByRole("link", { name: "Invia via email" }).getAttribute("href"));
    assert.equal(mail.protocol, "mailto:");
    assert.match(mail.searchParams.get("subject"), /Anna Maria & Gian Luca/);
    const sharedLink = new URL(mail.searchParams.get("body").split("\n").at(-1));
    assert.equal(sharedLink.pathname, `/invite/${slug}`);
    assert.equal(sharedLink.searchParams.has("editor"), false);
    assert.equal(sharedLink.searchParams.has("d"), true);
    console.log("PASS: local editor preview and guest-only email link");

    await studio.getByRole('button',{name:'Compleanno',exact:true}).click();
    const config = studio.getByRole('region',{name:'Configuratore compleanno'});
    await config.getByRole('button',{name:'Calcio',exact:true}).click();
    await config.getByLabel('Palette calcio').selectOption('inter');
    await config.getByLabel('Età del festeggiato').fill('37');
    await config.getByLabel('Composizione').selectOption('mixed');
    await config.getByLabel('Materiale').selectOption('clear');
    const preview = config.locator('.bday-balloons');
    assert.deepEqual(await preview.locator('.bday-balloon--digit').allTextContents(),['3','7']);
    await config.getByLabel('Numero sul palloncino').fill('100');
    assert.deepEqual(await preview.locator('.bday-balloon--digit').allTextContents(),['1','0','0']);
    assert.equal(await preview.getAttribute('data-balloon-material'),'clear');
    assert.equal(await preview.evaluate(el=>el.style.getPropertyValue('--balloon-colour')),'#1747ae');
    await studio.reload();
    const restored = studio.getByRole('region',{name:'Configuratore compleanno'});
    await restored.getByRole('button',{name:'Calcio',exact:true}).waitFor();
    assert.equal(await restored.getByLabel('Numero sul palloncino').inputValue(),'100');
    assert.equal(await restored.getByLabel('Età del festeggiato').inputValue(),'37');
    console.log('PASS paid Studio theme, football palette, advanced preview changes and reload persistence');

    const venue = restored.getByRole('button',{name:'Notte nerazzurra'});
    await venue.click();
    assert.equal(await venue.getAttribute('aria-pressed'),'true');
    assert.equal(await restored.getByLabel('Numero sul palloncino').inputValue(),'100');
    await restored.getByText('Immagini e stemmi personalizzati',{exact:true}).click();
    const rights = restored.getByRole('checkbox',{name:/Confermo di avere i diritti/});
    const artwork = restored.getByLabel('Ambientazione o copertina',{exact:true});
    const badge = restored.getByLabel('Personaggio o stemma',{exact:true});
    assert.equal(await artwork.count(),0);
    assert.equal(await badge.count(),0);
    await rights.check();
    const raster = await studio.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 48;
      const context = canvas.getContext('2d');
      context.fillStyle = '#406292';
      context.fillRect(0,0,48,48);
      return canvas.toDataURL('image/png').split(',')[1];
    });
    const asset = {name:'fixture.png',mimeType:'image/png',buffer:Buffer.from(raster,'base64')};
    await artwork.setInputFiles(asset);
    await restored.getByAltText('Anteprima ambientazione o copertina').waitFor();
    await badge.setInputFiles(asset);
    await restored.getByAltText('Anteprima personaggio o stemma').waitFor();
    await studio.reload();
    await restored.getByText('Immagini e stemmi personalizzati',{exact:true}).click();
    assert.equal(await rights.isChecked(),true);
    await restored.getByAltText('Anteprima ambientazione o copertina').waitFor();
    await restored.getByAltText('Anteprima personaggio o stemma').waitFor();
    await restored.getByRole('button',{name:'Ripristina personaggio o stemma'}).click();
    assert.equal(await restored.getByAltText('Anteprima personaggio o stemma').count(),0);
    await studio.evaluate(() => {
      const read = FileReader.prototype.readAsDataURL;
      FileReader.prototype.readAsDataURL = function(file) {
        this.addEventListener('loadend', () => {
          setTimeout(() => { window.assetReadCompleted = true; }, 0);
        }, { once:true });
        window.completeAssetRead = () => read.call(this,file);
      };
    });
    await badge.setInputFiles(asset);
    await studio.waitForFunction(() => typeof window.completeAssetRead === 'function');
    await rights.uncheck();
    await studio.evaluate(() => window.completeAssetRead());
    await studio.waitForFunction(() => window.assetReadCompleted === true);
    const cleanedDraft = await studio.evaluate((key) => JSON.parse(localStorage.getItem(key)), draftKey);
    for (const key of ['themeRights','themeArtwork','themeBadge']) assert.equal(cleanedDraft[key],undefined);
    console.log('PASS: paid Studio variant selection, rights before upload, two previews, reload and reset');


  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
