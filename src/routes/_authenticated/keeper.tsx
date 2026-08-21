import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Crown, Feather, Inbox, Mail, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { LibraryHeader } from "@/components/LibraryHeader";
import { ScrollComposer } from "@/components/ScrollComposer";
import { ChatPanel } from "@/components/ChatPanel";
import { getMyAccount } from "@/lib/desk.functions";
import {
  getConversationWith,
  getCorrespondence,
  getKeeperInbox,
  getLibraryLedger,
  getSuggestionSlips,
  publishKeeperScroll,
  reviewSubmission,
  sendMessageToWriter,
} from "@/lib/keeper.functions";
import { useSessionUser } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/keeper")({
  head: () => ({
    meta: [
      { title: "The Keeper's Chamber — The Library of Thoughts" },
      { name: "description", content: "Review submitted scrolls and tend the library." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: KeeperChamber,
});

type Tab = "incoming" | "letters" | "suggestions" | "publish" | "ledger";

const TABS: { id: Tab; label: string; icon: typeof Inbox }[] = [
  { id: "incoming", label: "INCOMING SCROLLS", icon: Inbox },
  { id: "letters", label: "CORRESPONDENCE", icon: Mail },
  { id: "suggestions", label: "SUGGESTIONS", icon: Feather },
  { id: "publish", label: "WRITE & PUBLISH", icon: ScrollText },
  { id: "ledger", label: "THE LEDGER", icon: BookOpenCheck },
];

function KeeperChamber() {
  const { user } = useSessionUser();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("incoming");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [selectedWriter, setSelectedWriter] = useState<string | null>(null);

  const accountQuery = useQuery({ queryKey: ["my-account"], queryFn: () => getMyAccount() });
  const isKeeper = accountQuery.data?.isKeeper === true;

  const inboxQuery = useQuery({
    queryKey: ["keeper-inbox"],
    queryFn: () => getKeeperInbox(),
    enabled: isKeeper,
  });
  const correspondenceQuery = useQuery({
    queryKey: ["keeper-correspondence"],
    queryFn: () => getCorrespondence(),
    enabled: isKeeper,
  });
  const conversationQuery = useQuery({
    queryKey: ["keeper-conversation", selectedWriter],
    queryFn: () => getConversationWith({ data: { userId: selectedWriter! } }),
    enabled: isKeeper && !!selectedWriter,
    refetchInterval: 8000,
  });
  const suggestionsQuery = useQuery({
    queryKey: ["keeper-suggestions"],
    queryFn: () => getSuggestionSlips(),
    enabled: isKeeper,
  });
  const ledgerQuery = useQuery({
    queryKey: ["keeper-ledger"],
    queryFn: () => getLibraryLedger(),
    enabled: isKeeper,
  });
  // Message updates via polling (refetchInterval on conversation queries).

  if (accountQuery.data && !isKeeper) {
    return (
      <div className="min-h-screen bg-background">
        <LibraryHeader />
        <div className="flex items-center justify-center px-4 py-24">
          <div className="parchment-panel max-w-md rounded-md p-8 text-center">
            <Crown className="mx-auto h-8 w-8 text-seal" aria-hidden="true" />
            <h1 className="mt-4 font-display text-xl text-ink">This chamber is sealed</h1>
            <p className="mt-3 font-fell text-sm italic leading-relaxed text-ink-faded">
              Only the keeper of the library may pass this door. Your own desk, however, is always
              open to you.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const decide = async (submissionId: string, decision: "approved" | "rejected") => {
    try {
      await reviewSubmission({
        data: { submissionId, decision, feedback: feedback[submissionId]?.trim() || undefined },
      });
      toast.success(
        decision === "approved"
          ? "The scroll has been published upon the shelves."
          : "The scroll has been returned to its writer.",
        { description: "The writer will find your verdict — and your words — upon their desk." },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["keeper-inbox"] }),
        queryClient.invalidateQueries({ queryKey: ["library-scrolls"] }),
        queryClient.invalidateQueries({ queryKey: ["keeper-ledger"] }),
      ]);
    } catch (err) {
      toast.error("The verdict could not be recorded.", {
        description: err instanceof Error ? err.message : "Try again in a moment.",
      });
    }
  };

  const publishOwn = async (values: { title: string; category: string; content: string }) => {
    await publishKeeperScroll({ data: values });
    toast.success("Your scroll rests upon its shelf, open to every reader.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["library-scrolls"] }),
      queryClient.invalidateQueries({ queryKey: ["keeper-ledger"] }),
    ]);
  };

  const sendToWriter = async (body: string) => {
    if (!selectedWriter) return;
    await sendMessageToWriter({ data: { userId: selectedWriter, body } });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["keeper-conversation", selectedWriter] }),
      queryClient.invalidateQueries({ queryKey: ["keeper-correspondence"] }),
    ]);
  };

  const submissions = inboxQuery.data ?? [];
  const pending = submissions.filter((s) => s.status === "pending");
  const reviewed = submissions.filter((s) => s.status !== "pending");
  const correspondence = correspondenceQuery.data ?? [];
  const suggestions = suggestionsQuery.data ?? [];
  const ledger = ledgerQuery.data ?? [];

  return (
    <div className="min-h-screen bg-background">
      <LibraryHeader />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
        <div className="text-center">
          <Crown className="mx-auto h-7 w-7 text-gold" aria-hidden="true" />
          <h1 className="gilded mt-2 font-display text-3xl sm:text-4xl">The Keeper's Chamber</h1>
          <p className="mt-2 font-fell text-sm italic text-muted-foreground sm:text-base">
            Here the scrolls arrive, the letters wait, and the ledger remembers everything.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="desk-tab inline-flex items-center gap-2 rounded-md px-4 py-2 font-display text-xs tracking-widest"
              data-active={tab === id}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {label}
              {id === "incoming" && pending.length > 0 && (
                <span className="rounded-full bg-seal px-2 py-0.5 text-[10px] text-parchment">
                  {pending.length}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {tab === "incoming" && (
            <div className="space-y-6">
              {pending.length === 0 && reviewed.length === 0 && (
                <p className="text-center font-fell text-sm italic text-muted-foreground">
                  No scrolls have been sent to you yet. The writers are still gathering their
                  courage.
                </p>
              )}
              {pending.length > 0 && (
                <section aria-label="Pending submissions">
                  <h2 className="font-display text-base tracking-[0.14em] text-parchment">
                    AWAITING YOUR JUDGEMENT · {pending.length}
                  </h2>
                  <ul className="mt-4 space-y-4">
                    {pending.map((s) => (
                      <li key={s.id} className="parchment-panel rounded-md p-6">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-lg text-ink">{s.title}</p>
                            <p className="mt-1 font-fell text-xs italic text-ink-faded">
                              by {s.author_name} · for the {s.category} shelf ·{" "}
                              {new Date(s.created_at).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                            className="btn-plaque rounded-md px-3 py-1.5 text-xs"
                          >
                            {expanded === s.id ? "Roll it up" : "Unroll & read"}
                          </button>
                        </div>
                        {expanded === s.id && (
                          <div className="mt-4 rounded-sm border border-ink/15 bg-parchment/60 p-4">
                            {s.content.split(/\n\s*\n/).map((p, i) => (
                              <p key={i} className="mt-3 font-body text-sm leading-relaxed text-ink first:mt-0">
                                {p}
                              </p>
                            ))}
                          </div>
                        )}
                        <textarea
                          value={feedback[s.id] ?? ""}
                          onChange={(e) =>
                            setFeedback((f) => ({ ...f, [s.id]: e.target.value }))
                          }
                          rows={2}
                          maxLength={1000}
                          placeholder="A word for the writer — praise, guidance, or the reason it must wait…"
                          aria-label="Feedback for the writer"
                          className="parchment-input mt-4 w-full resize-none rounded-sm px-3 py-2 font-body text-sm"
                        />
                        <div className="mt-3 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => decide(s.id, "approved")}
                            className="btn-plaque rounded-md px-5 py-2 text-sm"
                          >
                            Approve & Publish
                          </button>
                          <button
                            type="button"
                            onClick={() => decide(s.id, "rejected")}
                            className="btn-plaque rounded-md px-5 py-2 text-sm opacity-80"
                          >
                            Return to Writer
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {reviewed.length > 0 && (
                <section aria-label="Reviewed submissions">
                  <h2 className="font-display text-base tracking-[0.14em] text-parchment">
                    ALREADY JUDGED
                  </h2>
                  <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                    {reviewed.map((s) => (
                      <li key={s.id} className="parchment-panel rounded-md p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-base text-ink">{s.title}</p>
                            <p className="mt-0.5 font-fell text-xs italic text-ink-faded">
                              by {s.author_name} · {s.category}
                            </p>
                          </div>
                          <span
                            className="status-seal"
                            data-tone={s.status === "approved" ? "approved" : "rejected"}
                          >
                            {s.status === "approved" ? "PUBLISHED" : "RETURNED"}
                          </span>
                        </div>
                        {s.keeper_feedback && (
                          <p className="mt-2 font-fell text-xs italic text-ink-faded">
                            Your words: “{s.keeper_feedback}”
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {tab === "letters" && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="parchment-panel rounded-md p-5">
                <h2 className="font-display text-sm tracking-[0.14em] text-ink">THE WRITERS</h2>
                {correspondence.length === 0 ? (
                  <p className="mt-3 font-fell text-sm italic text-ink-faded">
                    No letters have arrived yet.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {correspondence.map((c) => (
                      <li key={c.userId}>
                        <button
                          type="button"
                          onClick={() => setSelectedWriter(c.userId)}
                          className="desk-tab w-full rounded-md px-3 py-2 text-left"
                          data-active={selectedWriter === c.userId}
                        >
                          <p className="font-display text-xs tracking-wide">{c.name}</p>
                          <p className="mt-0.5 truncate font-fell text-xs italic opacity-75">
                            {c.lastMessage}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="parchment-panel rounded-md p-5 lg:col-span-2">
                <h2 className="font-display text-sm tracking-[0.14em] text-ink">
                  {selectedWriter
                    ? `LETTERS WITH ${(
                        correspondence.find((c) => c.userId === selectedWriter)?.name ??
                        "THE WRITER"
                      ).toUpperCase()}`
                    : "PRIVATE CORRESPONDENCE"}
                </h2>
                <div className="mt-4">
                  {selectedWriter && user ? (
                    <ChatPanel
                      messages={conversationQuery.data ?? []}
                      myId={user.id}
                      onSend={sendToWriter}
                      placeholder="Write to this writer…"
                      emptyText="The correspondence begins with you."
                    />
                  ) : (
                    <p className="py-8 text-center font-fell text-sm italic text-ink-faded">
                      Choose a writer to open your private correspondence.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "suggestions" && (
            <div>
              {suggestions.length === 0 ? (
                <p className="text-center font-fell text-sm italic text-muted-foreground">
                  The suggestion box is empty. Readers have not whispered yet.
                </p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {suggestions.map((s) => (
                    <li key={s.id} className="parchment-panel rounded-md p-5">
                      <p className="font-display text-base text-ink">{s.topic}</p>
                      {s.reason && (
                        <p className="mt-2 font-fell text-sm italic leading-relaxed text-ink-faded">
                          “{s.reason}”
                        </p>
                      )}
                      <p className="mt-3 font-body text-[10px] italic text-ink-faded">
                        left{" "}
                        {new Date(s.created_at).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "publish" && (
            <div className="mx-auto max-w-3xl">
              <ScrollComposer
                heading="WRITE A SCROLL OF YOUR OWN"
                blurb="The keeper's ink needs no judgement — what you seal here is published upon the shelves at once, bearing your name."
                submitLabel="Seal & Publish at Once"
                onSubmit={publishOwn}
              />
            </div>
          )}

          {tab === "ledger" && (
            <div className="parchment-panel overflow-x-auto rounded-md p-6">
              <h2 className="font-display text-sm tracking-[0.14em] text-ink">
                EVERY SCROLL, ITS READERS AND ITS HEARTS
              </h2>
              <table className="mt-4 w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-ink/20">
                    <th className="py-2 pr-4 font-display text-xs tracking-widest text-ink">SCROLL</th>
                    <th className="py-2 pr-4 font-display text-xs tracking-widest text-ink">SHELF</th>
                    <th className="py-2 pr-4 font-display text-xs tracking-widest text-ink">AUTHOR</th>
                    <th className="py-2 pr-4 text-right font-display text-xs tracking-widest text-ink">READS</th>
                    <th className="py-2 text-right font-display text-xs tracking-widest text-ink">HEARTS</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((row) => (
                    <tr key={row.id} className="border-b border-ink/10 last:border-0">
                      <td className="py-2.5 pr-4 font-body text-sm text-ink">{row.title}</td>
                      <td className="py-2.5 pr-4 font-fell text-xs italic text-ink-faded">{row.category}</td>
                      <td className="py-2.5 pr-4 font-fell text-xs italic text-ink-faded">{row.author_name}</td>
                      <td className="py-2.5 pr-4 text-right font-body text-sm text-ink">{row.reads_count}</td>
                      <td className="py-2.5 text-right font-body text-sm text-seal">{row.likes_count} ♥</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
