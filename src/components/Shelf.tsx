import { Link } from "@tanstack/react-router";
import { mostReadId, type LoadedShelf, type ScrollSummary } from "@/lib/library-data";

function ScrollObject({ scroll, featured }: { scroll: ScrollSummary; featured: boolean }) {
  return (
    <Link
      to="/scroll/$id"
      params={{ id: scroll.slug }}
      className="scroll-object group flex w-40 shrink-0 flex-col items-center gap-3 rounded-lg p-3 outline-none sm:w-44"
      aria-label={`Open the scroll "${scroll.title}" by ${scroll.author_name}, from the ${scroll.category} shelf`}
    >
      <div className="relative w-full">
        <div className="scroll-body w-full">
          <span className="scroll-rod scroll-rod-left" aria-hidden="true" />
          <span className="scroll-rod scroll-rod-right" aria-hidden="true" />
          {featured ? (
            <>
              <span className="scroll-band" aria-hidden="true" />
              <span className="scroll-seal" aria-hidden="true" title="Most read on this shelf">
                ✦
              </span>
            </>
          ) : null}
        </div>
      </div>
      <div className="scroll-tag w-full rounded-sm px-2.5 py-1.5 text-center transition-transform duration-300 group-hover:-translate-y-0.5">
        <p className="font-fell text-[13px] leading-tight">{scroll.title}</p>
        <p className="mt-0.5 font-body text-[10px] italic text-ink-faded">by {scroll.author_name}</p>
        <p className="mt-0.5 font-body text-[10px] italic text-ink-faded">
          read {scroll.reads_count} times · {scroll.likes_count} ♥
        </p>
      </div>
    </Link>
  );
}

export function Shelf({ shelf }: { shelf: LoadedShelf }) {
  const featuredId = mostReadId(shelf.scrolls);

  return (
    <section aria-label={`${shelf.name} shelf`} className="cabinet px-4 pb-6 pt-5 sm:px-7">
      <div className="mb-5 flex flex-col items-center gap-1.5 text-center">
        <div className="cabinet-plaque">
          <h2 className="engraved text-base text-parchment sm:text-lg">
            {shelf.name.toUpperCase()}
          </h2>
        </div>
        <p className="font-fell text-xs italic text-muted-foreground sm:text-sm">{shelf.tagline}</p>
      </div>

      <div className="cabinet-interior px-3 pb-5 pt-7 sm:px-5">
        <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-6 sm:gap-x-4">
          {shelf.scrolls.map((scroll) => (
            <ScrollObject key={scroll.id} scroll={scroll} featured={scroll.id === featuredId} />
          ))}
        </div>
        <div className="shelf-plank mt-2" aria-hidden="true" />
      </div>
    </section>
  );
}
