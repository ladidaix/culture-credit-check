/**
 * Flag-a-credit proposals: the pure rules behind the literal flag on every
 * credit row. A flag proposes an edit (add a source to a missing credit, or
 * correct a sourced or conflicting one). A source link is always required,
 * and the proposal is scored with the same three-independent-source vet as
 * community corrections. Nothing here publishes anything: a human reviews,
 * and below three independent sources the proposal stays pending.
 */
import { vetCorrection } from "@/lib/community-notes";
import type { VetResult, VetSource } from "@/lib/community-notes";
import { isHttpsUrl } from "@/lib/correction-draft";
import { SOURCE_CLASS_LABEL } from "@/lib/credit-constants";
import type { Confidence, SourceClass } from "@/lib/credit-constants";

export type FlagSource = { url: string; sourceClass: SourceClass };

export type FlagProposal = {
  /** Who should be credited, when the flag names a maker. */
  maker: string;
  /** What should change, in the reporter's words. */
  correction: string;
  /** One to three supporting sources. The first is required. */
  sources: FlagSource[];
  name: string;
  contact: string;
};

export type FlagTarget = {
  recordId: string;
  recordTitle: string;
  recordArtist: string;
  recordYear: number;
  role: string;
  confidence: Confidence;
  /** Current maker on file, when there is one. */
  currentMaker?: string | undefined;
};

export type FlagErrors = Partial<Record<"maker" | "correction" | "source1" | "source2" | "source3", string>>;

export function validateFlagProposal(target: FlagTarget, proposal: FlagProposal): FlagErrors {
  const errors: FlagErrors = {};
  const needsMaker = target.confidence === "missing" || target.confidence === "unsourced";
  if (needsMaker && !proposal.maker.trim() && !proposal.correction.trim()) {
    errors.maker = "Name the maker this source credits, or describe what should change.";
  }
  if (!needsMaker && !proposal.correction.trim() && !proposal.maker.trim()) {
    errors.correction = "Describe what should change, or name the maker it should credit.";
  }
  proposal.sources.forEach((source, index) => {
    const key = `source${index + 1}` as "source1" | "source2" | "source3";
    const url = source.url.trim();
    if (index === 0 && !url) {
      errors[key] = "A source link is required. We don't accept unsourced edits.";
    } else if (url && !isHttpsUrl(url)) {
      errors[key] = "Enter a full source link that starts with https://.";
    }
  });
  return errors;
}

const domainOf = (url: string) => {
  try {
    return new URL(url.trim()).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** Live three-source vet for the sources typed so far. Owner defaults to the
 * domain, so two links from one site count once, never twice. */
export function vetFlagProposal(proposal: FlagProposal, today: string): VetResult {
  const sources: VetSource[] = proposal.sources
    .filter((s) => isHttpsUrl(s.url))
    .map((s) => ({
      url: s.url.trim(),
      sourceClass: SOURCE_CLASS_LABEL[s.sourceClass],
      owner: domainOf(s.url),
      date: today,
      relation: "supports" as const,
    }));
  return vetCorrection({
    text: `${proposal.maker} ${proposal.correction}`.trim(),
    sources,
    today,
  });
}

export function buildFlagPacket(
  target: FlagTarget,
  proposal: FlagProposal,
  context: { date: string; recordLink: string; vet: VetResult },
): string {
  const lines = [
    "Culture Credit Check flag: proposed credit edit",
    `Date: ${context.date}`,
    `Record: ${target.recordTitle}, ${target.recordArtist} (${target.recordYear})`,
    `Record link: ${context.recordLink}`,
    `Credit flagged: ${target.role}, currently ${target.confidence}${
      target.currentMaker ? ` (${target.currentMaker})` : ", no maker on file"
    }`,
    "",
  ];
  if (proposal.maker.trim()) lines.push(`Proposed maker: ${proposal.maker.trim()}`);
  if (proposal.correction.trim()) lines.push(`What should change: ${proposal.correction.trim()}`);
  lines.push("", "Supporting sources (source required, three independent sources to clear):");
  proposal.sources
    .filter((s) => s.url.trim())
    .forEach((s, i) => {
      lines.push(`${i + 1}. ${s.url.trim()} (${SOURCE_CLASS_LABEL[s.sourceClass]})`);
    });
  lines.push(
    "",
    `Auto-vet at submission: ${context.vet.independentSupports} of ${context.vet.needed} independent sources. ${context.vet.explanation}`,
    "Status: pending review. The credit does not change until a human checks the sources.",
  );
  if (proposal.name.trim()) lines.push(`Name: ${proposal.name.trim()}`);
  if (proposal.contact.trim()) lines.push(`Contact: ${proposal.contact.trim()}`);
  return lines.join("\n");
}
