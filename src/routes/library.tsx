import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Feather, ScrollText, Send } from "lucide-react";
import { toast } from "sonner";
import { LibraryHeader } from "@/components/LibraryHeader";
import { Shelf } from "@/components/Shelf";
import { groupIntoShelves, topScrolls } from "@/lib/library-data";
import { leaveSuggestion, listLibraryScrolls } from "@/lib/scrolls.functions";
import hallImage from "@/assets/library-hall.jpg";

const scrollsQuery = queryOptions({
  queryKey: ["library-scrolls"],
  queryFn: () => listLibraryScrolls(),
});

export const Route = createFileRoute("/library")({
  loader: ({ context }) => context.queryClient.ensureQueryData(scrollsQuery),
  head: () => ({
    meta: [
      { title: "The Grand Hall — The Library of Thoughts" },
      {
        name: "description",
        content:
          "Browse the wooden shelves of the Library of Thoughts: cabinets of thoughts, philosophy, reflections, ideas, knowledge and stories, each holding aged scrolls.",
      },
      { property: "og:title", content: "The Grand Hall — The Library of Thoughts" },
      {
        property: "og:description",
        content: "Browse handcrafted shelves of aged scrolls and choose a manuscript to unroll.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LibraryPage,
  errorComponent: LibraryError,
});

function LibraryError() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="parchment-panel max-w-md rounded-md p-8 text-center">
        <h1 className="font-display text-xl text-ink">The hall is shrouded in dust</h1>
        <p className="mt-3 font-fell text-sm italic leading-relaxed text-ink-faded">
          The shelves could not be reached just now. Return to the entrance and try again.
        </p>
        <Link
          to="/"
          className="btn-plaque mt-6 inline-flex items-center justify-center rounded-md px-5 py-2.5 text-sm"
        >
          Return to the Entrance
        </Link>
      </div>
    </div>
  );
}

function SuggestionDesk() {
  const [topic, setTopic] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || busy) return;
    setBusy(true);
    try {
      await leaveSuggestion({ data: { topic: topic.trim(), reason: reason.trim() || undefined } });
      setTopic("");
      setReason("");
      toast.success("Your suggestion has been sealed and left at the keeper's desk.", {
        description: "The keeper of the library reads every note.",
      });
    } catch {
      toast.error("The note slipped from your hand. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Suggest a topic" className="mx-auto mt-14 max-w-2xl px-4 sm:px-6">
      <div className="parchment-panel rounded-md p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Feather className="h-5 w-5 text-seal" aria-hidden="true" />
          <h2 className="font-display text-lg tracking-[0.12em] text-ink">THE SUGGESTION SCROLL</h2>
        </div>
        <p className="mt-2 font-fell text-sm italic leading-relaxed text-ink-faded">
          Wish to see a subject preserved in ink? Leave a note for the keeper — or take up the
          quill yourself and write the scroll from your own desk.
        </p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="suggestion-topic" className="mb-1 block font-display text-xs tracking-widest text-ink">
              SUBJECT
            </label>
            <input
              id="suggestion-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              required
              maxLength={120}
              placeholder="e.g. The silence between two thoughts"
              className="parchment-input w-full rounded-sm px-3 py-2 font-body text-base"
            />
          </div>
          <div>
            <label htmlFor="suggestion-reason" className="mb-1 block font-display text-xs tracking-widest text-ink">
              WHY IT DESERVES INK <span className="text-ink-faded">(optional)</span>
            </label>
            <textarea
              id="suggestion-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              maxLength={600}
              placeholder="Tell the keeper why this subject calls to you…"
              className="parchment-input w-full resize-none rounded-sm px-3 py-2 font-body text-base"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="btn-plaque inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {busy ? "Sealing…" : "Seal & Leave the Note"}
          </button>
        </form>
      </div>
    </section>
  );
}

function LibraryPage() {
  const { data: scrolls } = useSuspenseQuery(scrollsQuery);
  const shelves = groupIntoShelves(scrolls);
  const greatShelf = {
    id: "great-scrolls",
    name: "The Great Scrolls",
    tagline: "The most visited manuscripts in the entire library",
    scrolls: topScrolls(scrolls, 3),
  };

  return (
    <div className="min-h-screen bg-background">
      <LibraryHeader />

      {/* Hall banner */}
      <div
        className="relative flex h-56 items-end justify-center overflow-hidden bg-cover bg-center sm:h-72"
        style={{ backgroundImage: `url(${hallImage})` }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, oklch(0.08 0.02 50 / 0.55), transparent 40%, oklch(0.17 0.028 58) 98%)",
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 pb-8 text-center">
          <p className="rise-in font-fell text-sm italic text-parchment/85 sm:text-base">
            You step into the grand hall. Dust drifts through the candlelight.
          </p>
          <p
            className="rise-in mt-2 font-display text-xs tracking-[0.25em] text-gold sm:text-sm"
            style={{ animationDelay: "0.2s" }}
          >
            {shelves.length} SHELVES · {scrolls.length} SCROLLS · MANY HANDS
          </p>
        </div>
      </div>

      {/* Shelves */}
      <main className="mx-auto max-w-6xl space-y-12 px-4 pb-20 pt-10 sm:px-6">
        <div className="rise-in flex items-center justify-center gap-3 text-center">
          <ScrollText className="h-5 w-5 text-gold" aria-hidden="true" />
          <p className="max-w-xl font-body text-base italic leading-relaxed text-muted-foreground sm:text-lg">
            Choose a cabinet, reach for a scroll, and it will unroll for you. The wax seal marks
            the most read manuscript on each shelf — and every scroll may receive your heart.
          </p>
        </div>

        {greatShelf.scrolls.length > 0 && <Shelf shelf={greatShelf} />}
        {shelves.map((shelf) => (
          <Shelf key={shelf.id} shelf={shelf} />
        ))}

        <SuggestionDesk />

        <footer className="pt-6 text-center">
          <div className="ornament-divider mx-auto max-w-md text-gold">❦</div>
          <p className="mt-4 font-fell text-sm italic text-muted-foreground">
            The keeper tends the shelves. The writers fill them. The readers give them life.
          </p>
        </footer>
      </main>
    </div>
  );
}
