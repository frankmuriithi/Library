import { Link } from "@tanstack/react-router";
import { DoorOpen } from "lucide-react";
import { AtmospherePanel } from "@/components/AtmospherePanel";
import { AccountControls } from "@/components/AccountControls";

export function LibraryHeader() {
  return (
    <header className="texture-wood sticky top-0 z-40 border-b border-border/60 shadow-[0_10px_30px_-10px_oklch(0.04_0.01_48/0.9)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="btn-plaque inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs sm:text-sm"
          aria-label="Return to the entrance doors"
        >
          <DoorOpen className="h-4 w-4 text-gold-bright" aria-hidden="true" />
          <span className="hidden sm:inline">Entrance</span>
        </Link>

        <div className="text-center">
          <p className="gilded font-display text-lg leading-none sm:text-2xl">
            The Library of Thoughts
          </p>
          <p className="mt-1 hidden font-fell text-xs italic text-muted-foreground sm:block">
            The keeper writes the scrolls · the readers give them life
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AccountControls />
          <AtmospherePanel />
        </div>
      </div>
    </header>
  );
}
