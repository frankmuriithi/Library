import { useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_NAMES } from "@/lib/library-data";

interface ScrollComposerProps {
  heading: string;
  blurb: string;
  submitLabel: string;
  onSubmit: (values: { title: string; category: string; content: string }) => Promise<void>;
}

export function ScrollComposer({ heading, blurb, submitLabel, onSubmit }: ScrollComposerProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORY_NAMES[0] ?? "Thoughts");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (content.trim().length < 40) {
      toast.error("A scroll deserves more ink than that.", {
        description: "Write at least a few sentences before sealing it.",
      });
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), category, content: content.trim() });
      setTitle("");
      setContent("");
      setCategory(CATEGORY_NAMES[0] ?? "Thoughts");
    } catch (err) {
      toast.error("The scroll could not be sent.", {
        description: err instanceof Error ? err.message : "Try again in a moment.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="parchment-panel rounded-md p-6 sm:p-8">
      <h2 className="font-display text-lg tracking-[0.12em] text-ink">{heading}</h2>
      <p className="mt-2 font-fell text-sm italic leading-relaxed text-ink-faded">{blurb}</p>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="composer-title" className="mb-1 block font-display text-xs tracking-widest text-ink">
            TITLE OF THE SCROLL
          </label>
          <input
            id="composer-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
            maxLength={140}
            placeholder="e.g. On the patience of rivers"
            className="parchment-input w-full rounded-sm px-3 py-2 font-body text-base"
          />
        </div>
        <div>
          <label htmlFor="composer-category" className="mb-1 block font-display text-xs tracking-widest text-ink">
            WHICH SHELF SHALL IT REST UPON?
          </label>
          <select
            id="composer-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="parchment-input w-full rounded-sm px-3 py-2 font-body text-base"
          >
            {CATEGORY_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="composer-content" className="mb-1 block font-display text-xs tracking-widest text-ink">
            THE WORDS THEMSELVES
          </label>
          <textarea
            id="composer-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={10}
            maxLength={20000}
            placeholder="Unroll your thoughts here. Leave an empty line between paragraphs…"
            className="parchment-input w-full resize-y rounded-sm px-3 py-2 font-body text-base leading-relaxed"
          />
          <p className="mt-1 text-right font-body text-xs italic text-ink-faded">
            {content.trim().length} / 20000
          </p>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="btn-plaque inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-sm disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {busy ? "Sealing…" : submitLabel}
        </button>
      </form>
    </div>
  );
}
