import { createFileRoute, notFound, redirect, useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { RecordContent, RecordNotFoundState } from "@/components/record/record-content";
import { Button } from "@/components/ui/button";
import { getRecordServer } from "@/lib/corpus-server";

type RecordSearch = { demo?: boolean };

export const Route = createFileRoute("/records/$recordId")({
  validateSearch: (search: Record<string, unknown>): RecordSearch =>
    search["demo"] === true || search["demo"] === "true" ? { demo: true } : {},
  beforeLoad: ({ params, search }) => {
    throw redirect({
      to: "/",
      search: { record: params.recordId, ...(search.demo ? { demo: true } : {}) },
      replace: true,
    });
  },
  // Server-side lookup keeps the corpus off the client entirely;
  // beforeLoad redirects to /?record= today, so this loader is the
  // fallback path if that redirect ever comes off.
  loader: async ({ params }) => {
    const record = await getRecordServer({ data: { id: params.recordId } });
    if (!record) throw notFound();
    return { record };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Record not found | Culture Credit Check" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { record } = loaderData;
    const title = `${record.title} by ${record.artist}: credits check | Culture Credit Check`;
    const description = `Credits for ${record.title} by ${record.artist} (${record.year}), grouped by role with the source and confidence state of every credit.`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: RecordPage,
  notFoundComponent: RecordNotFound,
  errorComponent: RecordError,
});

function RecordNotFound() {
  return <RecordNotFoundState />;
}

function RecordError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-24 text-center sm:px-8">
      <h1 className="text-3xl font-semibold">This record didn't load</h1>
      <p className="mt-4 text-muted-foreground">Something went wrong. Try again in a moment.</p>
      <Button
        className="mt-8"
        onClick={() => {
          router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

function RecordPage() {
  const { record } = Route.useLoaderData();
  const search = Route.useSearch();
  return <RecordContent record={record} demo={search.demo === true} />;
}
