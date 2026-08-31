import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Feather, KeyRound, Mail, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { apiLogin, apiRegister, apiHealth, setSession } from "@/lib/api";
import { getMyAccount } from "@/lib/desk.functions";
import { useSessionUser } from "@/lib/session";

function sanitizeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//")) return undefined;
  return value;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search) => ({ redirect: sanitizeRedirect(search["redirect"]) }),
  head: () => ({
    meta: [
      { title: "The Writer's Door — The Library of Thoughts" },
      {
        name: "description",
        content:
          "Sign in or create an account to write scrolls and send them to the keeper of the Library of Thoughts.",
      },
      { property: "og:title", content: "The Writer's Door — The Library of Thoughts" },
      {
        property: "og:description",
        content: "Take up the quill: sign in to write scrolls for the library.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { redirect: redirectTarget } = Route.useSearch();
  const navigate = useNavigate();
  const { user, ready } = useSessionUser();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [apiUp, setApiUp] = useState<boolean | null>(null);

  useEffect(() => {
    void apiHealth().then(setApiUp);
  }, []);

  useEffect(() => {
    if (!ready || !user) return;
    let cancelled = false;
    void getMyAccount()
      .then((account) => {
        if (cancelled) return;
        const target = redirectTarget ?? (account.isKeeper ? "/keeper" : "/desk");
        void navigate({ to: target, replace: true });
      })
      .catch(() => {
        if (!cancelled) void navigate({ to: redirectTarget ?? "/desk", replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [ready, user, navigate, redirectTarget]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        if (!displayName.trim()) {
          toast.error("Please choose a name for your scrolls.");
          setBusy(false);
          return;
        }
        const res = await apiRegister(email.trim(), password, displayName.trim());
        setSession(res.access, res.refresh, res.user);
        toast.success("Welcome to the registry.");
      } else {
        const res = await apiLogin(email.trim(), password);
        setSession(res.access, res.refresh, res.user);
        toast.success("The door opens.");
      }
      // force session hook refresh by reload or navigate
      const account = await getMyAccount();
      const target = redirectTarget ?? (account.isKeeper ? "/keeper" : "/desk");
      void navigate({ to: target, replace: true });
    } catch (err: any) {
      toast.error(err?.message || "Could not open the door.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
        <div className="text-center">
          <ScrollText className="mx-auto h-10 w-10 text-seal" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl tracking-widest text-ink">
            THE WRITER&apos;S DOOR
          </h1>
          <p className="mt-2 font-fell text-sm italic text-ink-faded">
            Sign the ledger to write scrolls for the library.
          </p>
        </div>

        {apiUp === false && (
          <div className="parchment-panel mt-6 rounded-lg border border-ember/40 p-4 text-center">
            <p className="font-fell text-sm text-ink">
              The library ledger is offline. Start the Django backend, then try again:
            </p>
            <pre className="mt-2 overflow-x-auto rounded bg-wood-deep/10 p-2 text-left font-mono text-xs text-ink">
cd backend && bash run.sh
            </pre>
          </div>
        )}

        <div className="parchment-panel mt-8 rounded-lg p-6 shadow-lg">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className="desk-tab rounded-md px-3 py-2 font-display text-xs tracking-widest"
              data-active={mode === "signin"}
            >
              RETURN TO YOUR DESK
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="desk-tab rounded-md px-3 py-2 font-display text-xs tracking-widest"
              data-active={mode === "signup"}
            >
              TAKE UP THE QUILL
            </button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1 block font-display text-xs tracking-widest text-ink"
                >
                  THE NAME UPON YOUR SCROLLS
                </label>
                <input
                  id="auth-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Aurelia of the North"
                  className="parchment-input w-full rounded-sm px-3 py-2 font-body text-base"
                />
              </div>
            )}
            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block font-display text-xs tracking-widest text-ink"
              >
                EMAIL
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@somewhere.com"
                className="parchment-input w-full rounded-sm px-3 py-2 font-body text-base"
              />
            </div>
            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block font-display text-xs tracking-widest text-ink"
              >
                PASSWORD
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="At least six characters"
                  className="parchment-input w-full rounded-sm px-3 py-2 pr-10 font-body text-base"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-faded hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="btn-plaque flex w-full items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm disabled:opacity-60"
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {busy
                ? "Turning the key…"
                : mode === "signup"
                  ? "Join the Registry"
                  : "Open the Door"}
            </button>
          </form>

          <div className="ornament-divider mx-auto mt-6 max-w-[200px] text-seal">❦</div>

          <p className="mt-6 text-center font-fell text-xs italic text-ink-faded">
            Only wish to read?{" "}
            <Link to="/library" className="text-seal underline underline-offset-2">
              The shelves are open to all
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
