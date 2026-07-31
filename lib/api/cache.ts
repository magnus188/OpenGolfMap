import { createHash } from "node:crypto";

export function strongEtag(body: string | Uint8Array): string {
  const hash = createHash("sha256")
    .update(typeof body === "string" ? new TextEncoder().encode(body) : body)
    .digest("base64url");
  return `"sha256-${hash}"`;
}

export function matchesEtag(request: Request, etag: string): boolean {
  return request.headers
    .get("if-none-match")
    ?.split(",")
    .map((value) => value.trim())
    .includes(etag) ?? false;
}
