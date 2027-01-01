import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import {
  checkRateLimit,
  validateFeedbackSend,
  type FeedbackSendInput,
  type FeedbackSendResult,
} from "@/lib/feedback-send";

/** Feedback reaches the maintainer with no email required from the sender.
 * Delivery chain, first configured wins:
 * 1. RESEND_API_KEY set: email via Resend to FEEDBACK_TO.
 * 2. FEEDBACK_GITHUB_TOKEN or GITHUB_TOKEN set: GitHub issue on the repo.
 * 3. FormSubmit free endpoint to the maintainer inbox (one activation click
 *    in that inbox the first time, then it just works). */

const FEEDBACK_TO = "ladidaix@gmail.com";
const SUBJECT = "Culture Credit Check feedback";

async function viaResend(apiKey: string, packet: string, replyEmail: string): Promise<boolean> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env["FEEDBACK_FROM"] || "Culture Credit Check <onboarding@resend.dev>",
      to: [process.env["FEEDBACK_TO"] || FEEDBACK_TO],
      subject: SUBJECT,
      text: packet,
      ...(replyEmail ? { reply_to: replyEmail } : {}),
    }),
  });
  return res.ok;
}

async function viaGitHub(token: string, packet: string, replyEmail: string): Promise<boolean> {
  const repo = process.env["FEEDBACK_GITHUB_REPO"] || "ladidaix/culture-credit-check-agpl";
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      title: SUBJECT,
      body: replyEmail ? `${packet}\n\nReply email (optional, sender supplied): ${replyEmail}` : packet,
      labels: ["feedback"],
    }),
  });
  return res.ok;
}

async function viaFormSubmit(
  packet: string,
  replyEmail: string,
): Promise<"sent" | "activation" | "failed"> {
  const res = await fetch(`https://formsubmit.co/ajax/${FEEDBACK_TO}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Referer: "https://culturecreditcheck.org/feedback",
      Origin: "https://culturecreditcheck.org",
    },
    body: JSON.stringify({
      _subject: SUBJECT,
      _template: "box",
      ...(replyEmail ? { email: replyEmail } : {}),
      message: packet,
    }),
  });
  const data = (await res.json().catch(() => null)) as
    | { success?: string | boolean; message?: string }
    | null;
  if (data && (data.success === true || data.success === "true")) return "sent";
  if (data?.message && /activat/i.test(data.message)) return "activation";
  return "failed";
}

export const sendFeedbackServer = createServerFn({ method: "POST" })
  .inputValidator((data: FeedbackSendInput) => data)
  .handler(async ({ data }): Promise<FeedbackSendResult> => {
    const valid = validateFeedbackSend(data);
    if (!valid.ok) {
      return {
        ok: false,
        error:
          valid.error === "spam"
            ? "That did not go through. Wait a moment and try again."
            : valid.error,
      };
    }
    const ip =
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ||
      getRequestHeader("x-real-ip") ||
      "unknown";
    if (!checkRateLimit(ip)) {
      return { ok: false, error: "Too many messages in a row. Wait a few minutes and try again." };
    }
    try {
      const resendKey = process.env["RESEND_API_KEY"];
      if (resendKey && (await viaResend(resendKey, valid.packet, valid.replyEmail))) {
        return { ok: true, via: "resend" };
      }
      const githubToken = process.env["FEEDBACK_GITHUB_TOKEN"] || process.env["GITHUB_TOKEN"];
      if (githubToken && (await viaGitHub(githubToken, valid.packet, valid.replyEmail))) {
        return { ok: true, via: "github" };
      }
      const formSubmit = await viaFormSubmit(valid.packet, valid.replyEmail);
      if (formSubmit === "sent") return { ok: true, via: "formsubmit" };
      if (formSubmit === "activation") {
        return {
          ok: false,
          error:
            "Sending is almost switched on. Copy the packet below for now, and try send again soon.",
        };
      }
    } catch {
      // fall through to the honest failure below
    }
    return {
      ok: false,
      error: "That did not send. Copy the packet below and try again in a bit.",
    };
  });
