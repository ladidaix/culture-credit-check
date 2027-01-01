/**
 * Accounts and identity prototype, local only.
 *
 * Decision: no account to read or check, a lightweight pseudonymous
 * account only to contribute. Open source governs code, method, data,
 * and self-hosting. Accounts govern who can write into the hosted
 * commons. Nothing here registers, submits, or syncs.
 */

export type IdentityMethod = "passkey" | "magic-link" | "github" | "bluesky";

export const IDENTITY_METHODS: {
  id: IdentityMethod;
  label: string;
  summary: string;
  publicData: string[];
  privateData: string[];
  caution: string;
}[] = [
  {
    id: "passkey",
    label: "Passkey, recommended",
    summary:
      "Sign in with your device or credential manager. No password, and no email address required to create the account.",
    publicData: ["Your chosen handle", "Your notes, ratings, and version history"],
    privateData: ["Passkey public key and credential ID", "Hashed anti-abuse signals on a short retention clock"],
    caution: "Add a second passkey on another device, because recovery is the weak point.",
  },
  {
    id: "magic-link",
    label: "Email magic link, recovery and fallback",
    summary:
      "Email stays optional. If you add one, it's for recovery and correction notices, never shown publicly and never used for marketing.",
    publicData: ["Your chosen handle", "Your notes, ratings, and version history"],
    privateData: ["Your email address", "Hashed anti-abuse signals on a short retention clock"],
    caution: "Whoever controls the inbox controls recovery, so a magic link alone doesn't unlock moderation or verified-role actions.",
  },
  {
    id: "github",
    label: "Link GitHub, optional",
    summary:
      "Prove you control a GitHub handle, useful for developers and self-hosters. Never required to contribute.",
    publicData: ["Your chosen handle", "GitHub handle, only if you choose to show it"],
    privateData: ["Linking token, encrypted and revocable", "Hashed anti-abuse signals on a short retention clock"],
    caution: "Requiring GitHub would exclude journalists who aren't developers, so it's an option, not a gate.",
  },
  {
    id: "bluesky",
    label: "Link Bluesky, optional",
    summary:
      "Prove you control a Bluesky handle through AT Protocol OAuth, requesting identity scope only, never broad write access just to sign in.",
    publicData: ["Your chosen handle", "Bluesky handle, only if you choose to show it"],
    privateData: ["Linking token, encrypted and revocable", "Hashed anti-abuse signals on a short retention clock"],
    caution: "Many journalists are on Bluesky, but requiring it would hand our gatekeeping to a platform.",
  },
];

export const IDENTITY_TIERS = [
  {
    label: "Reader, no account",
    summary: "Search, check a link, read notes and history, copy receipts, and export, free with no signup. This never gets a login wall.",
  },
  {
    label: "Contributor, pseudonymous",
    summary: "A stable handle, which can be a pseudonym, for notes, ratings, wiki-style edits, and public corrections. No legal name, no phone number, no newsroom email required.",
  },
  {
    label: "Verified role, optional",
    summary: "Optionally prove journalist, creator, researcher, or librarian by linking an account or domain you control. It never buys rating weight.",
  },
] as const;

export function validatePrototypeHandle(handle: string): string[] {
  const errors: string[] = [];
  const h = handle.trim();
  if (h.length < 3) errors.push("Pick a handle of at least three characters. A pseudonym is fine.");
  if (h.length > 30) errors.push("Keep the handle to 30 characters or fewer.");
  if (!/^[a-zA-Z0-9_.-]+$/.test(h)) errors.push("Use letters, numbers, dots, dashes, or underscores in the handle.");
  if (/^~/.test(h)) errors.push("Handles can't start with a tilde, which is reserved for temporary accounts.");
  return errors;
}
