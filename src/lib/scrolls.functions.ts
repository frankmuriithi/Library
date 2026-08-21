import {
  apiListScrolls,
  apiGetScroll,
  apiRecordRead,
  apiCheckHeart,
  apiLeaveHeart,
  apiLeaveSuggestion,
} from "@/lib/api";

export async function listLibraryScrolls() {
  try {
    return await apiListScrolls();
  } catch (err) {
    console.error("[library] failed to load scrolls:", err);
    // Return empty shelves so the hall still opens when the API is offline
    return [];
  }
}

export async function getScrollBySlug(args: { data: { slug: string } }) {
  return apiGetScroll(args.data.slug);
}

export async function recordScrollRead(args: { data: { scrollId: string } }) {
  return apiRecordRead(args.data.scrollId);
}

export async function checkHeart(args: { data: { scrollId: string; likerKey: string } }) {
  return apiCheckHeart(args.data.scrollId, args.data.likerKey);
}

export async function leaveHeart(args: { data: { scrollId: string; likerKey: string } }) {
  return apiLeaveHeart(args.data.scrollId, args.data.likerKey);
}

export async function leaveSuggestion(args: {
  data: { topic: string; reason?: string };
}) {
  return apiLeaveSuggestion(args.data.topic, args.data.reason);
}
