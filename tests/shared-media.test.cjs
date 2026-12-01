const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const records = new Map();
const blob = {
  async put(key, body, options) {
    assert.equal(options.access, "private");
    assert.equal(options.addRandomSuffix, false);
    records.set(key, body);
  },
  async get(key, options) {
    assert.equal(options.access, "private");
    return records.has(key) ? { statusCode: 200, stream: new Response(records.get(key)).body } : null;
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
