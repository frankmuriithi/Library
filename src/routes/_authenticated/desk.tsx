import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Inbox, Mail, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { LibraryHeader } from "@/components/LibraryHeader";
import { ScrollComposer } from "@/components/ScrollComposer";
import { ChatPanel } from "@/components/ChatPanel";
import {
  getKeeperConversation,
  getMyAccount,
  getMySubmissions,
  sendMessageToKeeper,
  submitScrollToKeeper,
} from "@/lib/desk.functions";
import { useSessionUser } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/desk")({
  head: () => ({
    meta: [
      { title: "The Writer's Desk — The Library of Thoughts" },
      { name: "description", content: "Write scrolls and send them to the keeper for review." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WriterDesk,
});

function statusSeal(status: string) {
  if (status === "approved") return { label: "APPROVED & PUBLISHED", tone: "approved" };
  if (status === "rejected") return { label: "RETURNED BY THE KEEPER", tone: "rejected" };
  return { label: "AWAITING THE KEEPER", tone: "pending" };
}

function WriterDesk() {
  const { user } = useSessionUser();
  const queryClient = useQueryClient();

  const accountQuery = useQuery({ queryKey: ["my-account"], queryFn: () => getMyAccount() });
  const submissionsQuery = useQuery({
    queryKey: ["my-submissions"],
    queryFn: () => getMySubmissions(),
  });
  const conversationQuery = useQuery({
    queryKey: ["keeper-conversation"],
    queryFn: () => getKeeperConversation(),
    refetchInterval: 8000,
  });
  // Message updates via polling (refetchInterval on conversation queries).

  const submitScroll = async (values: { title: string; category: string; content: string }) => {
    await submitScrollToKeeper({ data: values });
    toast.success("Your scroll has been sealed and carried to the keeper.", {
      description: "You will find the keeper's judgement here, upon your desk.",
    });
    await queryClient.invalidateQueries({ queryKey: ["my-submissions"] });
  };

  const sendLetter = async (body: string) => {
    await sendMessageToKeeper({ data: { body } });
    await queryClient.invalidateQueries({ queryKey: ["keeper-conversation"] });
  };

  const account = accountQuery.data;
  const submissions = submissionsQuery.data ?? [];
  const freshVerdicts = submissions.filter(
    (s) => s.status !== "pending" && s.reviewed_at &&
      Date.now() - new Date(s.reviewed_at).getTime() < 1000 * 60 * 60 * 24 * 7,
  );

  return (
    <div className="min-h-screen bg-background">
      <LibraryHeader />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
        <div className="text-center">
          <h1 className="gilded font-display text-3xl sm:text-4xl">The Writer's Desk</h1>
          <p className="mt-2 font-fell text-sm italic text-muted-foreground sm:text-base">
            {account ? `Welcome, ${account.displayName}. ` : ""}
            Write your scroll, seal it, and send it to the keeper for judgement.
          </p>
        </div>

        {account?.isKeeper && (
          <div className="mx-auto mt-6 max-w-3xl">
            <Link
              to="/keeper"
              className="parchment-panel flex items-center justify-center gap-3 rounded-md p-4 transition-transform hover:-translate-y-0.5"
            >
              <Crown className="h-5 w-5 text-seal" aria-hidden="true" />
              <span className="font-display text-sm tracking-widest text-ink">
                YOU KEEP THIS LIBRARY — ENTER THE KEEPER'S CHAMBER
              </span>
            </Link>
          </div>
        )}

        {freshVerdicts.length > 0 && (
          <div className="mx-auto mt-6 max-w-3xl space-y-3">
            {freshVerdicts.map((s) => (
              <div
                key={s.id}
                className="parchment-panel rounded-md border-l-4 p-4"
                style={{ borderLeftColor: s.status === "approved" ? "oklch(0.55 0.12 145)" : "oklch(0.5 0.14 25)" }}
              >
                <p className="font-display text-xs tracking-widest text-ink">
                  {s.status === "approved"
                    ? `✦ "${s.title}" HAS BEEN PUBLISHED UPON THE SHELVES`
                    : `✦ "${s.title}" WAS RETURNED BY THE KEEPER`}
                </p>
                {s.keeper_feedback && (
                  <p className="mt-1 font-fell text-sm italic text-ink-faded">
                    The keeper writes: “{s.keeper_feedback}”
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ScrollComposer
              heading="COMPOSE A NEW SCROLL"
              blurb="Set down your thought, philosophy, or story. When it is finished, seal it — the keeper will read it, and if it is worthy, it will join the shelves bearing your name."
              submitLabel="Seal & Send to the Keeper"
              onSubmit={submitScroll}
            />
          </div>

          <div className="lg:col-span-2">
            <div className="parchment-panel rounded-md p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-seal" aria-hidden="true" />
                <h2 className="font-display text-base tracking-[0.12em] text-ink">
                  WORDS WITH THE KEEPER
                </h2>
              </div>
              <p className="mt-2 font-fell text-sm italic leading-relaxed text-ink-faded">
                A private correspondence. No other eyes may read what passes between you and the
                keeper.
              </p>
              <div className="mt-4">
                {user && (
                  <ChatPanel
                    messages={conversationQuery.data?.messages ?? []}
                    myId={user.id}
                    onSend={sendLetter}
                    placeholder="Write to the keeper…"
                    emptyText="No letters yet. Ask the keeper anything about your scrolls."
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <section aria-label="My sent scrolls" className="mt-12">
          <div className="flex items-center gap-3">
            <Inbox className="h-5 w-5 text-gold" aria-hidden="true" />
            <h2 className="font-display text-lg tracking-[0.12em] text-parchment">
              SCROLLS YOU HAVE SENT
            </h2>
          </div>
          {submissions.length === 0 ? (
            <p className="mt-4 font-fell text-sm italic text-muted-foreground">
              Your desk drawer is empty. Your first scroll awaits its ink.
            </p>
          ) : (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {submissions.map((s) => {
                const seal = statusSeal(s.status);
                return (
                  <li key={s.id} className="parchment-panel rounded-md p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display text-base text-ink">{s.title}</p>
                        <p className="mt-0.5 font-fell text-xs italic text-ink-faded">
                          {s.category} shelf · sent{" "}
                          {new Date(s.created_at).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <span className="status-seal" data-tone={seal.tone}>
                        {seal.label}
                      </span>
                    </div>
                    {s.keeper_feedback && (
                      <p className="mt-3 rounded-sm border border-ink/15 bg-parchment/60 px-3 py-2 font-fell text-sm italic text-ink-faded">
                        The keeper writes: “{s.keeper_feedback}”
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="mt-12 text-center">
          <ScrollText className="mx-auto h-5 w-5 text-gold" aria-hidden="true" />
          <p className="mt-2 font-fell text-sm italic text-muted-foreground">
            Every published scroll bears its writer's name, for as long as the library stands.
          </p>
        </div>
      </main>
    </div>
  );
}
