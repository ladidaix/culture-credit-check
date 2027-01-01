import { createFileRoute } from "@tanstack/react-router";
import { RecordQueryView } from "@/components/record/record-query-view";
import { SearchView } from "@/components/search/search-view";
import { buildHomeSearch, readHomeSearch } from "@/lib/home-search";

const DESCRIPTION =
  "Search anything you're about to publish and get sources you can cite, what conflicts, what is missing, and a receipt. Search like Google, cite like a journalist: only legitimate news, scholarly research (check the venue), primary and official records, and open catalogs.";

export const Route = createFileRoute("/")({
  validateSearch: readHomeSearch,
  head: () => ({
    meta: [
      { title: "Culture Credit Check | Source-linked credit checks for cultural journalism" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Culture Credit Check | Source-linked credit checks for cultural journalism" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://culturecreditcheck.org/og-image.png?v=20261230" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Culture Credit Check logo, three raspberry C letters on burgundy" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://culturecreditcheck.org/og-image.png?v=20261230" },
    ],
  }),
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  if (search.record) {
    return <RecordQueryView recordId={search.record} demo={search.demo === true} />;
  }
  return (
    <SearchView
      q={search.q ?? ""}
      roles={search.role ?? []}
      confidences={search.confidence ?? []}
      onChange={(q, roles, confidences) =>
        navigate({ to: ".", search: buildHomeSearch(q, roles, confidences), replace: true })
      }
    />
  );
}
