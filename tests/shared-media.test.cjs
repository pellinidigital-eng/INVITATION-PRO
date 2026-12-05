const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const records = new Map();
let shareSession;
class BlobPreconditionFailedError extends Error {}
const blob = {
  BlobPreconditionFailedError,
  async put(key, body, options) {
    assert.equal(options.access, "private");
    assert.equal(options.addRandomSuffix, false);
    if (options.allowOverwrite === false && records.has(key)) throw new BlobPreconditionFailedError();
    if (options.ifMatch !== undefined && options.ifMatch !== records.get(key)) throw new BlobPreconditionFailedError();
    records.set(key, body);
  },
  async get(key, options) {
    assert.equal(options.access, "private");
    return records.has(key) ? { statusCode: 200, stream: new Response(records.get(key)).body, blob:{ etag:records.get(key) } } : null;
  }
};

function load(relative, visited = new Map()) {
  const full = path.resolve(__dirname, "..", relative + ".ts");
  if (visited.has(full)) return visited.get(full).exports;
  const module = { exports: {} };
  visited.set(full, module);
  const compiled = ts.transpileModule(fs.readFileSync(full, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const resolve = (name) => {
    if (name === "@vercel/blob") return blob;
    if (name === "next/headers") return {cookies: () => ({ get: () => shareSession && {value: "test-session"} })};
    if (name === "@/lib/protected-access") return {
      ACCESS_COOKIE_NAME: "test", verifySessionCookie: async () => shareSession,
      toolAccessUnavailable: () => Response.json({}, {status:503})
    };
    if (name === "react") return { cache: (callback) => callback };
    if (name.startsWith("@/")) return load(name.slice(2), visited);
    return require(name);
  };
  new Function("require", "module", "exports", compiled)(resolve, module, module.exports);
  return module.exports;
}

const media = load("lib/shared-media");
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9lC9sAAAAASUVORK5CYII=";
const mp4 = "data:video/mp4;base64,AAAAGGZ0eXBpc29tMDAwMA==";
const music = "data:audio/mpeg;base64,SUQzAwAAAAAA";
const invite = Buffer.from(JSON.stringify({ names: "Anna Maria & Luca", eventType: "matrimonio" })).toString("base64url");

test("rejects SVG, fake MIME, music on free plan and cumulative overflow", () => {
  assert.equal(media.validateSharedMedia({ images: ["data:image/svg+xml;base64,PHN2Zz4="] }, true), null);
  assert.equal(media.validateSharedMedia({ images: [png.replace("image/png", "image/jpeg")] }, true), null);
  assert.equal(media.validateSharedMedia({ music }, false), null);
  const mobileM4a = mp4.replace("video/mp4", "audio/x-m4a");
  assert.equal(media.decodeSharedMedia(mobileM4a, "audio").mime, "audio/mp4");
  const large = Buffer.alloc(1_500_000);
  large.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const data = "data:image/png;base64," + large.toString("base64");
  assert.equal(media.validateSharedMedia({ images: [data, data] }, true), null);
  assert.deepEqual(Object.keys(media.validateSharedMedia({ images: [png], video: mp4, music }, true)), ["image-0", "video", "music"]);
});

test("serves valid single byte ranges and rejects out-of-range or multiple requests", async () => {
  const decoded = media.decodeSharedMedia(mp4, "video");
  const part = media.mediaResponse(decoded, "bytes=0-3");
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-range"), "bytes 0-3/16");
  assert.equal((await part.arrayBuffer()).byteLength, 4);
  assert.equal(media.mediaResponse(decoded, "bytes=90-99").status, 416);
  assert.equal(media.mediaResponse(decoded, "bytes=0-1,4-5").status, 416);
  assert.equal(media.mediaResponse(decoded, null).headers.get("x-content-type-options"), "nosniff");
});

test("a second instance resolves a private Blob record into public guest media routes", async () => {
  const saved = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = "simulated-local-store";
  try {
    const publisher = load("lib/published-invitation");
    const code = await publisher.publishInvitation(invite, "premium", media.validateSharedMedia({ images: [png], logo: png, video: mp4, music }, true));
    const guest = load("lib/published-invitation");
    const result = await guest.getPublishedInvitation(code);
    assert.deepEqual(result.invitation.images, [`/media/${code}/image-0`]);
    assert.equal(result.invitation.logo, `/media/${code}/logo`);
    assert.equal(result.invitation.video, `/media/${code}/video`);
    assert.equal(result.invitation.music, `/media/${code}/music`);
    assert.equal((await guest.getPublishedMedia(code, "image-0")).mime, "image/png");
    assert.equal(await guest.getPublishedMedia(code, "../draft"), null);
    assert.equal(await guest.getPublishedMedia("1234567890123456", "image-0"), null);
    records.set("invitations/v1/abcdefghijklmnop.json", JSON.stringify({ payload: invite, plan: "free" }));
    const legacy = await guest.getPublishedInvitation("abcdefghijklmnop");
    assert.equal(legacy.invitation.names, "Anna Maria & Luca");
    assert.deepEqual(legacy.invitation.images, []);
  } finally {
    if (saved === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = saved;
  }
});

test("upload route caps a streamed body and returns controlled storage errors", async () => {
  shareSession = {ok:true,value:{sub:"fixture"}};
  const upload = load("app/api/share/route");
  const routeRequest = (body) => new Request("http://localhost/api/share", {
    method: "POST", headers: { "content-type": "application/json" }, body
  });
  assert.equal((await upload.POST(routeRequest(" ".repeat(media.maxShareBytes + 1)))).status, 413);
  assert.equal((await upload.POST(routeRequest(JSON.stringify({ payload: invite, plan: "free", media: { music } })))).status, 422);
  const realPut = blob.put;
  blob.put = async () => { throw new Error("local simulated storage outage"); };
  try {
    assert.equal((await upload.POST(routeRequest(JSON.stringify({ payload: invite, plan: "premium" })))).status, 503);
  } finally {
    blob.put = realPut;
  }
});

test('legacy text links preserve supplied details and do not inherit demo fields', () => {
  const {decodeInvitation} = load('lib/share');
  const {normalizeInvitation} = load('lib/invitation-utils');
  const payload = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const empty = normalizeInvitation(decodeInvitation(payload({names: 'Anna Maria & Luca'})));
  for (const key of ['date', 'time', 'place', 'description', 'dressCode', 'whatsapp']) assert.equal(empty[key], '', key);
  const complete = normalizeInvitation(decodeInvitation(payload({names: 'Anna Maria & Luca', place: 'Villa Ada', date: '2027-05-01', time: '13:10'})));
  assert.equal(complete.place, 'Villa Ada');
  assert.equal(complete.time, '13:10');
});

test('WhatsApp handles national Italian, explicit international and existing link formats', () => {
  const {cleanWhatsApp} = load('lib/invitation-utils');
  for (const [input, expected] of [
    ['333 123 4567', '393331234567'], ['06 1234 5678', '390612345678'], ['0039 (06) 12345678', '390612345678'],
    ['+44 20 7946 0958', '442079460958'], ['0044 20 7946 0958', '442079460958'], ['393331234567','393331234567'],
    ['442079460958', '442079460958'], ['12',''], ['+39 04 ext 123456','']
  ]) assert.equal(cleanWhatsApp(input), expected, input);
});

test('Rome countdown handles winter, summer, today, previous day and daylight saving boundaries', () => {
  const {eventTiming, safeDate} = load('lib/event-time');
  for (const [date, time, now, phase, remaining] of [
    ['2027-01-08','17:30','2027-01-08T15:30Z','future',3600000],
    ['2027-07-08','17:30','2027-07-08T14:30Z','future',3600000],
    ['2027-07-08','17:30','2027-07-08T15:35Z','today'],
    ['2027-07-08','17:30','2027-07-08T22:01Z','past'],
    ['2027-03-28','02:30','2027-03-28T00:00Z','unset'],
    ['2027-10-31','02:30','2027-10-31T00:00Z','future',1800000]
  ]) assert.deepEqual(eventTiming(date,time,Date.parse(now)), remaining === undefined ? {phase} : {phase,remaining}, date);
  assert.equal(safeDate('2027-02-29'), '');
});

test('calendar export converts Rome time to UTC and supports all-day events', () => {
  const {calendarFile} = load('lib/event-time');
  const event = {date:'2027-07-08', time:'17:30', names:'Giorgio, Anna', place:'Via Roma\nMilano', slug:'giorgio-anna'};
  const ics = calendarFile(event, Date.parse('2027-01-01T10:00Z'));
  assert.match(ics, /DTSTART:20270708T153000Z\r\n/);
  assert.ok(ics.includes('SUMMARY:Giorgio\\, Anna\r\n'));
  assert.ok(ics.includes('LOCATION:Via Roma\\nMilano\r\n'));
  assert.match(calendarFile({...event,time:''}), /DTSTART;VALUE=DATE:20270708\r\n/);
});


test('publishing rejects anonymous and invalid sessions regardless of requested plan', async () => {
  const {POST} = load('app/api/share/route');
  for (const [session, status] of [[undefined,401],[{ok:false,reason:'grant_denied'},401],[{ok:false,reason:'grant_unavailable'},503]]) {
    shareSession = session;
    const request = new Request('http://invitation.test/api/share?p=premium', {method:'POST', body:'invalid request body'});
    assert.equal((await POST(request)).status, status);
    assert.equal(request.bodyUsed, false);
  }
});

test('guest styling keeps the 33 template catalog and honors organizer fonts', () => {
  const {templates} = load('lib/invitation-data');
  const {guestDesign, guestHeadlineFont} = load('lib/guest-design');
  assert.equal(new Set(templates.map(({id}) => id)).size, 33);
  const event = {eventType:'matrimonio',template:'lumiere',font:'Coordinato all’evento'};
  assert.equal(guestHeadlineFont(event).name, 'Great Vibes');
  assert.equal(guestHeadlineFont({...event,font:'Editorial serif'}).name, 'Editorial serif');
  assert.equal(guestHeadlineFont({...event,eventType:'compleanno'}).name, 'Dancing Script');
  assert.equal(guestDesign({...event,eventType:'baby-shower',template:'arcobaleno'}).label, 'Baby shower');
  assert.equal(guestDesign({...event,eventType:'baby-shower',template:'mongolfiera-rosa-celeste'}).label, 'Gender reveal');
});

test('custom seal monogram survives shared invite encoding and leaves legacy defaults intact', () => {
  const {blankInvitation} = load('lib/invitation-data');
  const {encodeInvitation, decodeInvitation} = load('lib/share');
  const {normalizeInvitation} = load('lib/invitation-utils');
  const invitation = {...blankInvitation, names:'Sofia & Luca', sealMonogram:' àLs-23 '};
  const shared = normalizeInvitation(decodeInvitation(encodeInvitation(invitation)));
  assert.equal(shared.sealMonogram,'ÀLS');
  assert.equal(normalizeInvitation(decodeInvitation(encodeInvitation({...invitation,sealMonogram:undefined}))).sealMonogram,undefined);
});

test('birthday settings survive sharing, preserve numeric overrides and reject invalid ranges', () => {
  const {blankInvitation} = load('lib/invitation-data');
  const {encodeInvitation,decodeInvitation} = load('lib/share');
  const {normalizeInvitation} = load('lib/invitation-utils');
  const {birthdayDemoSlugs,birthdayThemes,resolveBirthday} = load('lib/birthday-themes');
  assert.equal(Object.keys(birthdayThemes).length,12);
  assert.equal(birthdayDemoSlugs().length,17);
  const draft = {...blankInvitation,names:'Sofia',eventType:'compleanno',birthdayTheme:'calcio',footballPalette:'napoli',birthdayAge:'27',balloonNumber:'100',balloonMaterial:'glitter',balloonMode:'mixed',birthdayFarewell:'Grazie di cuore'};
  const settings = normalizeInvitation(decodeInvitation(encodeInvitation(draft)));
  assert.equal(resolveBirthday(settings).number,'100');
  assert.equal(resolveBirthday(settings).age,'27');
  assert.equal(resolveBirthday(settings).material,'glitter');
  assert.equal(resolveBirthday(settings).farewell,'Grazie di cuore');
  assert.equal(resolveBirthday({...settings,balloonNumber:undefined}).number,'27');
  assert.equal(resolveBirthday({...settings,birthdayTheme:'diciotto',balloonNumber:undefined,birthdayAge:undefined}).number,'18');
  assert.equal(normalizeInvitation({...draft,balloonNumber:'101',birthdayAge:'0',birthdayTheme:'invalid',balloonMaterial:'invalid'}).balloonNumber,undefined);
  assert.equal(normalizeInvitation({...draft,balloonNumber:'101',birthdayAge:'0',birthdayTheme:'invalid',balloonMaterial:'invalid'}).birthdayTheme,undefined);
  assert.equal(normalizeInvitation({...blankInvitation,names:'Mario & Giulia'}).birthdayTheme,undefined);
});

test('birthday variants resolve only in their family and survive text links without raster bytes', () => {
  const { blankInvitation } = load('lib/invitation-data');
  const { birthdayVariants } = load('lib/birthday-variants');
  const { resolveBirthday } = load('lib/birthday-themes');
  const { normalizeInvitation } = load('lib/invitation-utils');
  const { encodeInvitation, decodeInvitation } = load('lib/share');
  assert.equal(Object.keys(birthdayVariants).length, 21);
  for (const [id, variant] of Object.entries(birthdayVariants)) {
    const draft = { ...blankInvitation, names: 'Sofia', eventType: 'compleanno', birthdayTheme: variant.family,
      birthdayVariant: id, birthdayAge: '30', balloonNumber: '100', themeRights: 'confirmed', themeArtwork: png, themeBadge: png };
    const shared = normalizeInvitation(decodeInvitation(encodeInvitation(draft)));
    assert.equal(resolveBirthday(shared).artwork, variant.artwork ?? `variant-${id}`);
    assert.equal(resolveBirthday(shared).number, '100');
    assert.equal(shared.themeRights, 'confirmed');
    assert.equal(shared.themeArtwork, undefined);
    assert.equal(shared.themeBadge, undefined);
    assert.equal(normalizeInvitation({ ...draft, birthdayTheme: 'safari' }).birthdayVariant, undefined);
  }
  assert.equal(resolveBirthday({ themeRights:'confirmed', themeArtwork:'https://example.test/asset.png' }).image, undefined);
  assert.equal(resolveBirthday({ themeArtwork:png }).image, undefined);
});

test('organizer theme media require an authenticated premium birthday with declared rights', async () => {
  const previous = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = 'simulated-local-store';
  try {
    shareSession = { ok: true, value:{sub:"fixture"} };
    const { POST } = load('app/api/share/route');
    const { getPublishedInvitation, getPublishedMedia } = load('lib/published-invitation');
    const data = (body) => JSON.stringify(body);
    const payload = (fields) => Buffer.from(data({ names: 'Sofia', birthdayTheme: 'calcio', birthdayVariant: 'nerazzurra', ...fields })).toString('base64url');
    const valid = payload({ eventType: 'compleanno', themeRights: 'confirmed' });
    const undeclared = payload({ eventType: 'compleanno' });
    const media = { themeArtwork: png, themeBadge: png, themeCharacter: png };
    const publish = (payload, plan, media) => POST(new Request('http://localhost/api/share', {
      method:'POST', headers:{ 'content-type':'application/json' }, body: data({ payload, plan, media })
    }));
    assert.equal((await publish(valid, 'free', media)).status, 422);
    assert.equal((await publish(undeclared, 'premium', media)).status, 422);
    assert.equal((await publish(payload({ eventType:'matrimonio', themeRights:'confirmed' }), 'premium', media)).status, 422);
    assert.equal((await publish(valid, 'premium', { themeBadge:'data:image/svg+xml;base64,PHN2Zz4=' })).status, 422);

    const accepted = await publish(valid, 'premium', media);
    assert.equal(accepted.status, 201);
    const { code } = await accepted.json();
    const guest = await getPublishedInvitation(code);
    assert.equal(guest.invitation.themeArtwork, `/media/${code}/theme-art`);
    assert.equal(guest.invitation.themeBadge, `/media/${code}/theme-badge`);
    assert.equal(guest.invitation.themeCharacter, `/media/${code}/theme-character`);
    assert.equal((await getPublishedMedia(code, 'theme-character')).mime, 'image/png');
    assert.equal((await getPublishedMedia(code, 'theme-art')).mime, 'image/png');
    assert.equal((await getPublishedMedia(code, 'theme-badge')).mime, 'image/png');
    const unconfirmed = 'unconfirmed12345';
    records.set(`invitations/v1/${unconfirmed}.json`, data({ payload:undeclared, plan:'premium', media:{ 'theme-badge':png } }));
    assert.equal((await getPublishedInvitation(unconfirmed)).invitation.themeBadge, undefined);
    assert.equal(await getPublishedMedia(unconfirmed, 'theme-badge'), null);
  } finally {
    if (previous === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = previous;
  }
});

test('RSVP API isolates organizers, preserves concurrent responses and supports private guest edits', async () => {
  const prior = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.BLOB_READ_WRITE_TOKEN = 'local-rsvp-store';
  try {
    const { publishInvitation, getPublishedInvitation } = load('lib/published-invitation');
    const organizer = load('app/api/rsvp/[code]/organizer/route');
    const guest = load('app/api/rsvp/[code]/route');
    const code = await publishInvitation(invite, 'premium', {}, 'organizer-a');
    const legacy = await publishInvitation(invite, 'premium', {});
    const disabledPayload = Buffer.from(JSON.stringify({names:'Off',rsvpDefault:'off'})).toString('base64url');
    const disabled = await publishInvitation(disabledPayload, 'premium', {}, 'organizer-a');
    const { publishedRsvp } = load('lib/rsvp-store');
    assert.equal((await publishedRsvp(code)).enabled,true);
    assert.equal(await publishedRsvp(legacy),null);
    assert.equal(await publishedRsvp(disabled),null);
    const url = `https://invitation.test/api/rsvp/${code}`;
    const params = { params:{ code } };
    const request = (path, method, data, origin = 'https://invitation.test') => new Request(url + path,{
      method, headers:{ 'Content-Type':'application/json', origin }, body:JSON.stringify(data)
    });
    const details = { name:'Anna Bianchi', attending:true, adults:2, children:1, notes:'Arriveremo insieme' };
    const settings = { enabled:true, deadline:'', invited:50 };
    const first = 'a'.repeat(48);
    const second = 'b'.repeat(48);
    const save = (key,answer) => guest.POST(request('','POST',{ action:'save',key,answer }),params);
    const lookup = (key) => guest.POST(request('','POST',{ action:'load',key }),params);
    const update = (configuration) => organizer.PUT(request('/organizer','PUT',configuration),params);

    assert.equal((await save(first,details)).status,200);
    assert.equal((await guest.POST(request('','POST',{ action:'save',key:first,answer:details }),{params:{code:disabled}})).status,409);
    shareSession = undefined;
    assert.equal((await organizer.GET(new Request(url),params)).status,401);
    shareSession = { ok:true, value:{ sub:'organizer-b' } };
    assert.equal((await update({ settings })).status,404);
    shareSession.value.sub = 'organizer-a';
    assert.equal((await organizer.GET(new Request(url),{ params:{ code:legacy } })).status,404);
    assert.equal((await update({ settings })).status,200);

    const attempts = await Promise.all([save(first,details),save(second,{...details,name:'Mario Verdi'})]);
    assert.deepEqual(attempts.map(result => result.status),[200,200]);
    assert.equal((await lookup('c'.repeat(48))).status,404);
    assert.equal((await lookup(first)).headers.get('cache-control'),'no-store');
    assert.equal((await (await lookup(first)).json()).answer.name,'Anna Bianchi');
    assert.equal((await save(first,{...details,attending:false})).status,200);
    const panel = await (await organizer.GET(new Request(url),params)).json();
    assert.equal(panel.answers.length,2);
    assert.equal(panel.answers.find(answer => answer.name === 'Anna Bianchi').adults,0);
    assert.equal(panel.answers.find(answer => answer.name === 'Mario Verdi').children,1);
    assert.equal(panel.settings.invited,50);
    assert.equal(JSON.stringify(panel).includes(first),false);
    assert.equal(JSON.stringify(await getPublishedInvitation(code)).includes('organizer-a'),false);
    assert.equal((await guest.POST(request('','POST',{action:'save',key:first,answer:details},'https://cross-origin.test'),params)).status,422);
    assert.equal((await update({settings:{...settings,deadline:'2000-01-01'}})).status,200);
    assert.equal((await save(first,details)).status,409);
    assert.equal((await update({settings:{...settings,enabled:false},erase:true})).status,200);
    assert.deepEqual((await (await organizer.GET(new Request(url),params)).json()).answers,[]);
  } finally {
    if (prior === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = prior;
  }
});

test('RSVP respects the end of day in Rome and neutralizes spreadsheet formulas', () => {
  const { acceptsResponses, rsvpCsv } = load('lib/rsvp-values');
  const settings = {enabled:true,deadline:'2026-07-12'};
  assert.equal(acceptsResponses(settings,new Date('2026-07-12T21:59:59Z')),true);
  assert.equal(acceptsResponses(settings,new Date('2026-07-12T22:00:00Z')),false);
  assert.match(rsvpCsv([{name:'=2+2',attending:true,adults:1,children:0,notes:' Ciao, "ci sarò"'}]),/"'=2\+2"/);
});
