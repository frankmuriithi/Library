import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Flame } from "lucide-react";
import doorImage from "@/assets/door.jpg";
import hallImage from "@/assets/library-hall.jpg";

export function EntranceDoor() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const openDoors = () => {
    if (open) return;
    setOpen(true);
    window.setTimeout(() => {
      void navigate({ to: "/library" });
    }, 1900);
  };

  return (
    <div
      className={`door-scene relative h-svh w-full overflow-hidden bg-wood-deep ${
        open ? "doors-open" : ""
      }`}
    >
      {/* The hall revealed beyond the doors */}
      <div
        className="door-beyond absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${hallImage})` }}
        aria-hidden="true"
      />
      <div
        className="door-light-spill absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 70% at 50% 55%, oklch(0.85 0.12 80 / 0.35), transparent 70%)",
        }}
        aria-hidden="true"
      />

      {/* The doors themselves */}
      <button
        type="button"
        onClick={openDoors}
        aria-label="Open the doors and enter the Library of Thoughts"
        className="absolute inset-0 z-10 block h-full w-full cursor-pointer border-0 bg-transparent p-0"
      >
        <span className="sr-only">Enter the library</span>
        <span
          aria-hidden="true"
          className="door-panel door-panel-left absolute inset-y-0 left-0 w-1/2 bg-cover"
          style={{
            backgroundImage: `url(${doorImage})`,
            backgroundPosition: "left center",
            backgroundSize: "200% 100%",
          }}
        />
        <span
          aria-hidden="true"
          className="door-panel door-panel-right absolute inset-y-0 right-0 w-1/2 bg-cover"
          style={{
            backgroundImage: `url(${doorImage})`,
            backgroundPosition: "right center",
            backgroundSize: "200% 100%",
          }}
        />
        {/* Soft vignette over the doors, fades as they open */}
        <span
          aria-hidden="true"
          className="door-veil absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 90% at 50% 45%, transparent 40%, oklch(0.05 0.015 50 / 0.75) 100%)",
          }}
        />
      </button>

      {/* Invitation text */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-6 pt-16 text-center transition-opacity duration-700 sm:pt-24 ${
          open ? "opacity-0" : "opacity-100"
        }`}
      >
        <p className="rise-in font-fell text-sm italic tracking-wide text-gold sm:text-base">
          Beyond these doors lie words preserved through time
        </p>
        <h1
          className="gilded rise-in mt-4 text-4xl leading-tight sm:text-6xl md:text-7xl"
          style={{ animationDelay: "0.25s" }}
        >
          The Library
          <br />
          of Thoughts
        </h1>
        <p
          className="rise-in mt-5 max-w-md font-body text-base leading-relaxed text-parchment/80 sm:text-lg"
          style={{ animationDelay: "0.45s" }}
        >
          A personal archive of scrolls — thoughts, philosophy, stories — kept by one author,
          opened to every reader.
        </p>
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 pb-10 transition-opacity duration-700 ${
          open ? "opacity-0" : "opacity-100"
        }`}
      >
        <Flame className="flame-sway h-6 w-6 text-ember" aria-hidden="true" />
        <p className="hint-pulse font-display text-xs tracking-[0.3em] text-parchment/90 sm:text-sm">
          TOUCH THE DOORS TO ENTER
        </p>
      </div>
    </div>
  );
}
