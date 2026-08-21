import {
  apiMe,
  apiSubmitScroll,
  apiMySubmissions,
  apiKeeperConversation,
  apiSendToKeeper,
} from "@/lib/api";

export async function getMyAccount() {
  const me = await apiMe();
  return {
    id: me.id,
    displayName: me.display_name,
    isKeeper: me.isKeeper === true,
  };
}

export async function submitScrollToKeeper(args: {
  data: { title: string; category: string; content: string };
}) {
  return apiSubmitScroll(args.data);
}

export async function getMySubmissions() {
  return apiMySubmissions();
}

export async function getKeeperConversation() {
  return apiKeeperConversation();
}

export async function sendMessageToKeeper(args: { data: { body: string } }) {
  return apiSendToKeeper(args.data.body);
}
