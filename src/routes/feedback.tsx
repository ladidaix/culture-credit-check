import { createFileRoute } from "@tanstack/react-router";
import { FeedbackForm } from "@/components/feedback/feedback-form";
import { APP_NAME } from "@/lib/app-meta";

const TITLE = `Beta feedback | ${APP_NAME}`;
const DESCRIPTION =
  "A short feedback form for beta testers. Hit send and your message reaches us directly, no email required.";

export const Route = createFileRoute("/feedback")({
  validateSearch: (search: Record<string, unknown>): { record?: string } => {
    const record = search["record"];
    return typeof record === "string" && record.trim() ? { record } : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FeedbackPage,
});

function FeedbackPage() {
  const search = Route.useSearch();
  return <FeedbackForm initialRecordId={search.record} />;
}
