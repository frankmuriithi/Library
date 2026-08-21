import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Feather, LogOut, PenLine } from "lucide-react";
import { toast } from "sonner";
import { getMyAccount } from "@/lib/desk.functions";
import { useSessionUser, signOut } from "@/lib/session";

export function AccountControls() {
  const { user, ready } = useSessionUser();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const accountQuery = useQuery({
    queryKey: ["my-account"],
    queryFn: () => getMyAccount(),
    enabled: !!user,
    retry: false,
  });

  if (!ready) return <span className="inline-block w-8" aria-hidden="true" />;

  if (!user) {
    return (
      <Link
        to="/auth"
        search={{ redirect: undefined }}
        className="btn-plaque inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs sm:text-sm"
        aria-label="Sign in or create an account to write a scroll"
      >
        <Feather className="h-4 w-4 text-gold-bright" aria-hidden="true" />
        <span className="hidden sm:inline">Write a Scroll</span>
      </Link>
    );
  }

  const isKeeper = accountQuery.data?.isKeeper === true;
  const name = accountQuery.data?.displayName ?? "My Desk";

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    signOut();
    toast.success("The door closes softly behind you.");
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="flex items-center gap-2">
      <Link
        to={isKeeper ? "/keeper" : "/desk"}
        className="btn-plaque inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs sm:text-sm"
        aria-label={isKeeper ? "Enter the keeper's chamber" : "Go to your writer's desk"}
      >
        <PenLine className="h-4 w-4 text-gold-bright" aria-hidden="true" />
        <span className="hidden max-w-28 truncate sm:inline">{name}</span>
      </Link>
      <button
        type="button"
        onClick={handleSignOut}
        className="btn-plaque inline-flex items-center rounded-md px-2.5 py-2"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
