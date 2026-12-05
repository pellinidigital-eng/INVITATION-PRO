import { get } from "@vercel/blob";

export function readPrivateBlob(pathname: string, useCache = true) {
  // The SDK accepts an explicit loopback URL for its documented local emulator.
  const emulator = process.env.VERCEL_BLOB_API_URL;
  const source = emulator && /^http:\/\/127\.0\.0\.1:\d+$/.test(emulator) ? `${emulator}/${pathname}` : pathname;
  return get(source,{ access:"private",useCache });
}
