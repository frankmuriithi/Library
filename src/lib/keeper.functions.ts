import {
  apiKeeperInbox,
  apiReviewSubmission,
  apiPublishKeeperScroll,
  apiCorrespondence,
  apiConversationWith,
  apiSendToWriter,
  apiSuggestionSlips,
  apiLibraryLedger,
} from "@/lib/api";

export async function getKeeperInbox() {
  return apiKeeperInbox();
}

export async function reviewSubmission(args: {
  data: {
    submissionId: string;
    decision: "approved" | "rejected";
    feedback?: string;
  };
}) {
  return apiReviewSubmission(args.data);
}

export async function publishKeeperScroll(args: {
  data: { title: string; category: string; content: string };
}) {
  return apiPublishKeeperScroll(args.data);
}

export async function getCorrespondence() {
  return apiCorrespondence();
}

export async function getConversationWith(args: { data: { userId: string } }) {
  return apiConversationWith(args.data.userId);
}

export async function sendMessageToWriter(args: {
  data: { userId: string; body: string };
}) {
  return apiSendToWriter(args.data.userId, args.data.body);
}

export async function getSuggestionSlips() {
  return apiSuggestionSlips();
}

export async function getLibraryLedger() {
  return apiLibraryLedger();
}
