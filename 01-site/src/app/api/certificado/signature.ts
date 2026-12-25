import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const validity = 60 * 60 * 1000;

function signature(secret: string, reference: string) {
  return createHmac("sha256", secret)
    .update("portfolio:certificado:v1:")
    .update(reference)
    .digest("base64url");
}

export function issue(secret: string, now: number) {
  const id = randomBytes(16).toString("hex");
  const data = ["V1", id, now, now + validity].join(".");
  return data + "." + signature(secret, data);
}

export function verify(code: string, secret: string, now = Date.now()) {
  if (!/^V1\.[a-f0-9]{32}\.\d{13}\.\d{13}\.[\w-]{43}$/.test(code))
    return { status: "invalid" } as const;
  const [, id, start, end, digest] = code.split(".");
  const data = code.slice(0, code.lastIndexOf("."));
  if (
    !timingSafeEqual(
      Buffer.from(signature(secret, data)),
      Buffer.from(digest),
    ) ||
    +start > now ||
    +end - +start !== validity
  )
    return { status: "invalid" } as const;
  if (+end <= now) return { status: "expired" } as const;
  return { status: "valid", id, start: +start, end: +end } as const;
}
