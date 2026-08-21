import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAccessToken, getStoredUser } from "@/lib/api";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const token = getAccessToken();
    const user = getStoredUser();
    if (!token || !user) {
      throw redirect({ to: "/auth", search: { redirect: location.href } });
    }
    return { user };
  },
  component: () => <Outlet />,
});
