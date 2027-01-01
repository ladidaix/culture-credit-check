import { createServerFn } from "@tanstack/react-start";
import { resolveSourceLink, searchClaim } from "@/lib/source-check";
export const checkSourceLinkServer = createServerFn({ method: "POST" })
  .inputValidator((data: { url: string; claim: string }) => data)
  .handler(async ({ data }) => resolveSourceLink(data.url, data.claim));
export const searchClaimServer = createServerFn({ method: "POST" })
  .inputValidator((data: { claim: string }) => data)
  .handler(async ({ data }) => searchClaim(data.claim));
