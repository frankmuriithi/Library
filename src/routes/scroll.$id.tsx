import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Feather, Heart, Send } from "lucide-react";
import { toast } from "sonner";
import { AtmospherePanel } from "@/components/AtmospherePanel";
import { AccountControls } from "@/components/AccountControls";
import { checkHeart, getScrollBySlug, leaveHeart, recordScrollRead } from "@/lib/scrolls.functions";
import { getLikerKey, useSessionUser } from "@/lib/session";
import { FONT_CLASSES, FONT_SIZES, useAtmosphere } from "@/lib/atmosphere";

const scrollQuery = (slug: string) =>
  queryOptions({
    queryKey: ["scroll", slug],
    queryFn: () => getScrollBySlug({ data: { slug } }),
  });

export const Route = createFileRoute("/scroll/$id")({
  loader: async ({ params, context }) => {
    const scroll = await context.queryClient.ensureQueryData(scrollQuery(params.id));
    if (!scroll) throw notFound();
    return { scroll };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.scroll.title ?? "Scroll"} — The Library of Thoughts` },
      { name: "description", content: loaderData?.scroll.excerpt ?? "An ancient scroll." },
      {
        property: "og:title",
        content: `${loaderData?.scroll.title ?? "Scroll"} — The Library of Thoughts`,
      },
      { property: "og:description", content: loaderData?.scroll.excerpt ?? "An ancient scroll." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ScrollReader,
  notFoundComponent: ScrollMissing,
});

interface MarginNote {
  name: string;
  text: string;
  at: number;
}

function notesKey(scrollId: string) {
  return `library-of-thoughts-notes-${scrollId}`;
}

function loadNotes(scrollId: string): MarginNote[] {
  try {
    return JSON.parse(window.localStorage.getItem(notesKey(scrollId)) ?? "[]") as MarginNote[];
  } catch {
    return [];
  }
}

function MarginNotes({ scrollId }: { scrollId: string }) {
  const [notes, setNotes] = useState<MarginNote[]>(() => loadNotes(scrollId));
  const [name, setName] = useState("");
  const [text, setText] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const note: MarginNote = {
      name: name.trim() || "A passing reader",
      text: text.trim(),
      at: Date.now(),
    };
    const next = [...notes, note];
    setNotes(next);
    try {
      window.localStorage.setItem(notesKey(scrollId), JSON.stringify(next));
    } catch {
      /* session-only */
    }
    setText("");
    toast.success("Your note has been pressed into the margin.", {
      description: "The author reads every margin of every scroll.",
    });
  };

  return (
    <section aria-label="Margin notes" className="mx-auto mt-10 w-full max-w-3xl px-4 pb-20 sm:px-6">
      <div className="parchment-panel rounded-md p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Feather className="h-5 w-5 text-seal" aria-hidden="true" />
          <h2 className="font-display text-base tracking-[0.14em] text-ink">NOTES IN THE MARGIN</h2>
        </div>
        <p className="mt-2 font-fell text-sm italic text-ink-faded">
          Readers may not write scrolls — but the margins have always belonged to them.
        </p>

        {notes.length > 0 ? (
          <ul className="mt-5 space-y-3">
            {notes.map((note, i) => (
              <li
                key={i}
                className="rounded-sm border border-ink/20 bg-parchment/60 px-4 py-3 shadow-[inset_0_0_14px_oklch(0.6_0.06_72/0.2)]"
              >
                <p className="font-body text-base leading-relaxed text-ink">{note.text}</p>
                <p className="mt-1 font-fell text-xs italic text-ink-faded">— {note.name}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 font-fell text-sm italic text-ink-faded">
            The margin of this scroll is still blank. Yours could be the first hand upon it.
          </p>
        )}

        <form onSubmit={submit} className="mt-5 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Your name, or remain a passing reader"
            aria-label="Your name (optional)"
            className="parchment-input w-full rounded-sm px-3 py-2 font-body text-base"
          />
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            rows={3}
            maxLength={800}
            placeholder="Write your thoughts upon this scroll…"
            aria-label="Your feedback on this scroll"
            className="parchment-input w-full resize-none rounded-sm px-3 py-2 font-body text-base"
          />
          <button
            type="submit"
            className="btn-plaque inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Press into the Margin
          </button>
        </form>
      </div>
    </section>
  );
}

function HeartSeal({ scrollId, likesCount }: { scrollId: string; likesCount: number }) {
  const { user } = useSessionUser();
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(likesCount);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const key = getLikerKey(user?.id);
    checkHeart({ data: { scrollId, likerKey: key } })
      .then((r) => setLiked(r.liked))
      .catch(() => {});
  }, [user?.id, scrollId]);

  const leave = async () => {
    if (busy || liked) return;
    setBusy(true);
    const key = getLikerKey(user?.id);
    try {
      const result = await leaveHeart({ data: { scrollId, likerKey: key } });
      if (result.liked) {
        setLiked(true);
        setCount((c) => c + 1);
        toast.success("A heart now rests upon this scroll.", {
          description: "The keeper sees which scrolls are loved most.",
        });
      } else {
        setLiked(true);
      }
    } catch {
      toast.error("The wax would not take. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Leave a heart" className="mx-auto mt-10 w-full max-w-3xl px-4 sm:px-6">
      <div className="parchment-panel flex flex-col items-center rounded-md p-8 text-center">
        <button
          type="button"
          onClick={leave}
          disabled={busy || liked}
          aria-pressed={liked}
          aria-label={liked ? "You have left a heart on this scroll" : "Leave a heart on this scroll"}
          className="heart-seal"
          data-liked={liked}
        >
          <Heart
            className="h-9 w-9"
            fill={liked ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
        <p className="mt-4 font-display text-sm tracking-[0.18em] text-ink">
          {count} {count === 1 ? "HEART" : "HEARTS"} LEFT UPON THIS SCROLL
        </p>
        <p className="mt-1 font-fell text-sm italic text-ink-faded">
          {liked
            ? "Your heart rests here, sealed in red wax."
            : "If this scroll warmed you, press your heart into the wax."}
        </p>
      </div>
    </section>
  );
}

function ScrollReader() {
  const { id } = Route.useParams();
  const { data: scroll } = useSuspenseQuery(scrollQuery(id));
  const { atmosphere } = useAtmosphere();

  useEffect(() => {
    if (!scroll) return;
    const key = `lot-read-${scroll.id}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, "1");
    } catch {
      /* record anyway */
    }
    void recordScrollRead({ data: { scrollId: scroll.id } }).catch(() => {});
  }, [scroll]);

  if (!scroll) return null;
  const paragraphs = (scroll.content as unknown as string[]) ?? [];

  return (
    <div className="min-h-screen bg-background">
      {/* Minimal reading header */}
      <header className="texture-wood sticky top-0 z-40 border-b border-border/60 shadow-[0_10px_30px_-10px_oklch(0.04_0.01_48/0.9)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/library"
            className="btn-plaque inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs sm:text-sm"
            aria-label="Return the scroll to its shelf"
          >
            <ArrowLeft className="h-4 w-4 text-gold-bright" aria-hidden="true" />
            <span className="hidden sm:inline">Return to the Shelves</span>
          </Link>
          <div className="flex items-center gap-2">
            <AccountControls />
            <AtmospherePanel />
          </div>
        </div>
      </header>

      <main className="px-4 pb-10 pt-12 sm:px-6 sm:pt-16">
        {/* The unrolling manuscript */}
        <article
          className="manuscript relative mx-auto w-full max-w-3xl rounded-sm"
          data-parchment={atmosphere.parchment}
        >
          <span className="manuscript-rod manuscript-rod-top" aria-hidden="true" />
          <span className="manuscript-rod manuscript-rod-bottom" aria-hidden="true" />
          <span className="manuscript-frame" aria-hidden="true" />

          <div className="px-7 py-12 sm:px-14 sm:py-16">
            <header className="text-center">
              <p className="font-display text-[11px] tracking-[0.3em] text-ink-faded">
                FROM THE {scroll.category.toUpperCase()} SHELF
              </p>
              <h1 className="mt-4 font-display text-3xl leading-snug text-ink sm:text-4xl">
                {scroll.title}
              </h1>
              <p className="mt-4 font-fell text-sm italic text-ink-faded">
                Set down by <span className="not-italic text-seal">{scroll.author_name}</span> ·{" "}
                {scroll.date_label} · read {scroll.reads_count} times · {scroll.likes_count}{" "}
                {scroll.likes_count === 1 ? "heart" : "hearts"}
              </p>
              <div className="ornament-divider mx-auto mt-6 max-w-xs">❦</div>
            </header>

            <div
              className={`mt-8 leading-[1.85] text-ink ${FONT_CLASSES[atmosphere.font]}`}
              style={{ fontSize: FONT_SIZES[atmosphere.fontSize - 1] }}
            >
              {paragraphs.map((paragraph: string, i: number) => (
                <p key={i} className={`mt-6 first:mt-0 ${i === 0 ? "drop-cap" : ""}`}>
                  {paragraph}
                </p>
              ))}
            </div>

            <footer className="mt-12 text-center">
              <div className="ornament-divider mx-auto max-w-xs">❦</div>
              <p className="mt-4 font-fell text-sm italic text-ink-faded">
                Here the parchment ends, but the thought continues in the reader.
              </p>
            </footer>
          </div>
        </article>

        <HeartSeal scrollId={scroll.id} likesCount={scroll.likes_count} />
        <MarginNotes scrollId={scroll.id} />
      </main>
    </div>
  );
}

function ScrollMissing() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="parchment-panel max-w-md rounded-md p-8 text-center">
        <h1 className="font-display text-2xl text-ink">This scroll is missing</h1>
        <p className="mt-3 font-fell text-sm italic leading-relaxed text-ink-faded">
          Perhaps it was borrowed by another century, or perhaps it never existed at all.
        </p>
        <Link
          to="/library"
          className="btn-plaque mt-6 inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Return to the Shelves
        </Link>
      </div>
    </div>
  );
}
