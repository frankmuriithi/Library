export interface LibraryScroll {
  id: string;
  slug: string;
  title: string;
  category: string;
  date_label: string;
  excerpt: string;
  content: string[];
  author_id: string | null;
  author_name: string;
  reads_count: number;
  likes_count: number;
  created_at: string;
}

export type ScrollSummary = Pick<
  LibraryScroll,
  | "id"
  | "slug"
  | "title"
  | "category"
  | "date_label"
  | "excerpt"
  | "author_name"
  | "reads_count"
  | "likes_count"
  | "created_at"
>;

export interface ShelfMeta {
  id: string;
  name: string;
  tagline: string;
}

export interface LoadedShelf extends ShelfMeta {
  scrolls: ScrollSummary[];
}

export const SHELF_META: ShelfMeta[] = [
  { id: "thoughts", name: "Thoughts", tagline: "Unfinished ideas, kept warm by candlelight" },
  { id: "philosophy", name: "Philosophy", tagline: "Questions that outlive their askers" },
  { id: "reflections", name: "Reflections", tagline: "The author, examining the author" },
  { id: "ideas", name: "Ideas", tagline: "Blueprints for worlds that do not exist yet" },
  { id: "knowledge", name: "Knowledge", tagline: "What the centuries bothered to write down" },
  { id: "stories", name: "Stories", tagline: "Things that never happened, told truthfully" },
];

export const CATEGORY_NAMES: string[] = SHELF_META.map((s) => s.name);

export function groupIntoShelves(scrolls: ScrollSummary[]): LoadedShelf[] {
  const shelves: LoadedShelf[] = SHELF_META.map((meta) => ({
    ...meta,
    scrolls: scrolls.filter((s) => s.category === meta.name),
  }));
  const known = new Set(CATEGORY_NAMES);
  const stray = scrolls.filter((s) => !known.has(s.category));
  if (stray.length > 0) {
    shelves.push({
      id: "new-arrivals",
      name: "New Arrivals",
      tagline: "Fresh ink, not yet shelved",
      scrolls: stray,
    });
  }
  return shelves.filter((s) => s.scrolls.length > 0);
}

export function topScrolls(scrolls: ScrollSummary[], count: number): ScrollSummary[] {
  return [...scrolls].sort((a, b) => b.reads_count - a.reads_count).slice(0, count);
}

export function mostReadId(scrolls: ScrollSummary[]): string | null {
  if (scrolls.length === 0) return null;
  return scrolls.reduce((a, b) => (b.reads_count > a.reads_count ? b : a)).id;
}
