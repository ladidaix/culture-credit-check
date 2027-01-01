import { createFileRoute } from "@tanstack/react-router";
import { ReviewQueueView } from "@/components/review/review-queue-view";
import { APP_NAME } from "@/lib/app-meta";

const TITLE = `Re-verification queue | ${APP_NAME}`;
const DESCRIPTION =
  "Which corpus records to re-check first: conflicts, then unsourced or missing claims, then narrow sourcing. Review marks stay in your browser.";

export const Route = createFileRoute("/queue")({
  validateSearch: (search: Record<string, unknown>): { hide?: "reviewed" } =>
    search["hide"] === "reviewed" ? { hide: "reviewed" } : {},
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
  component: QueuePage,
});

function QueuePage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ReviewQueueView
      hideReviewed={search.hide === "reviewed"}
      onHideReviewedChange={(hide) =>
        navigate({ to: ".", search: hide ? { hide: "reviewed" } : {}, replace: true })
      }
    />
  );
}
