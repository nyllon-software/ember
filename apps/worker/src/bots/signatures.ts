import { fromBase64, toBase64 } from "../encoding";
import { SIGNING_SECRET_PREFIX } from "./keys";

// Signing what bots' webhooks are sent, as Standard Webhooks has it (standardwebhooks.com), so that a bot
// can tell a delivery is Ember's, with that project's libraries or a few lines of its own. Campfire signs
// nothing.

const encoder = new TextEncoder();

/**
 * The headers that sign `payload` with `signingSecret` (`webhookSigningSecretOf`): the delivery's `id`, when
 * it was sent, in seconds, and an HMAC-SHA-256 of both and the payload, which the time keeps from being
 * sent again later.
 */
export async function signatureHeaders(signingSecret: string, payload: string, id: string = crypto.randomUUID(), now = Date.now()): Promise<Record<string, string>> {
  const secret = fromBase64(signingSecret.slice(SIGNING_SECRET_PREFIX.length));
  if (!secret) throw new Error("The signing secret isn't base64");
  const timestamp = String(Math.floor(now / 1000));
  const key = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(`${id}.${timestamp}.${payload}`));
  // 32 bytes of base64 take one "=", which `toBase64` leaves out and the libraries want.
  return { "webhook-id": id, "webhook-timestamp": timestamp, "webhook-signature": `v1,${toBase64(new Uint8Array(signed))}=` };
}
