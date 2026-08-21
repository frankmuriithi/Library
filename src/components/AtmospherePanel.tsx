import { useEffect, useRef, useState } from "react";
import { Flame, Minus, Plus, X } from "lucide-react";
import {
  FONT_LABELS,
  LIGHTING_LABELS,
  PARCHMENT_LABELS,
  useAtmosphere,
  type LightingMode,
  type ParchmentTone,
  type ReadingFont,
} from "@/lib/atmosphere";

const LIGHTING_SWATCH: Record<LightingMode, string> = {
  candlelight: "radial-gradient(circle at 50% 80%, oklch(0.75 0.16 62), oklch(0.2 0.04 55) 75%)",
  moonlight: "radial-gradient(circle at 70% 20%, oklch(0.75 0.07 240), oklch(0.16 0.04 260) 75%)",
  golden: "radial-gradient(circle at 50% 15%, oklch(0.88 0.13 90), oklch(0.3 0.06 60) 78%)",
  ember: "radial-gradient(circle at 50% 85%, oklch(0.62 0.2 42), oklch(0.16 0.04 40) 75%)",
  night: "radial-gradient(circle at 50% 10%, oklch(0.4 0.07 255), oklch(0.1 0.03 262) 78%)",
};

const LIGHTING_ORDER: LightingMode[] = ["candlelight", "moonlight", "golden", "ember", "night"];
const FONT_ORDER: ReadingFont[] = ["serif", "fell", "garamond"];
const PARCHMENT_ORDER: ParchmentTone[] = ["light", "aged", "dark"];

export function AtmospherePanel() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { atmosphere, setLighting, setFont, setFontSize, setParchment } = useAtmosphere();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Adjust the atmosphere — lighting, typography, parchment"
        className="btn-plaque inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm"
      >
        <Flame className="flame-sway h-4 w-4 text-gold-bright" aria-hidden="true" />
        <span className="hidden sm:inline">Atmosphere</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Atmosphere and reading settings"
          className="parchment-panel absolute right-0 top-full z-50 mt-3 w-80 rounded-md p-5 rise-in"
        >
          <div className="flex items-start justify-between">
            <h2 className="font-display text-sm tracking-[0.18em] text-ink">ATMOSPHERE</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close atmosphere panel"
              className="rounded p-1 text-ink-faded transition-colors hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4">
            <h3 className="font-fell text-xs italic text-ink-faded">Light of the hall</h3>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {LIGHTING_ORDER.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setLighting(mode)}
                  aria-pressed={atmosphere.lighting === mode}
                  title={LIGHTING_LABELS[mode]}
                  className={`group flex flex-col items-center gap-1.5 rounded p-1 transition-transform hover:-translate-y-0.5 ${
                    atmosphere.lighting === mode ? "" : "opacity-70"
                  }`}
                >
                  <span
                    className={`h-9 w-9 rounded-full border-2 ${
                      atmosphere.lighting === mode
                        ? "border-seal shadow-[0_0_10px_oklch(0.5_0.14_35/0.6)]"
                        : "border-ink/30"
                    }`}
                    style={{ background: LIGHTING_SWATCH[mode] }}
                  />
                  <span className="text-[9px] leading-tight text-ink-faded">
                    {LIGHTING_LABELS[mode]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-fell text-xs italic text-ink-faded">Hand of the scribe</h3>
            <div className="mt-2 flex gap-2">
              {FONT_ORDER.map((font) => (
                <button
                  key={font}
                  type="button"
                  onClick={() => setFont(font)}
                  aria-pressed={atmosphere.font === font}
                  className={`flex-1 rounded border px-2 py-1.5 text-xs transition-colors ${
                    atmosphere.font === font
                      ? "border-seal bg-seal/15 text-ink"
                      : "border-ink/25 text-ink-faded hover:border-ink/50"
                  } ${
                    font === "serif"
                      ? "font-reading-serif"
                      : font === "fell"
                        ? "font-reading-fell"
                        : "font-reading-garamond"
                  }`}
                >
                  {FONT_LABELS[font]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between">
            <h3 className="font-fell text-xs italic text-ink-faded">Size of the script</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFontSize(atmosphere.fontSize - 1)}
                disabled={atmosphere.fontSize <= 1}
                aria-label="Decrease text size"
                className="rounded border border-ink/25 p-1 text-ink transition-colors hover:border-ink/60 disabled:opacity-30"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-4 text-center font-display text-xs text-ink">
                {atmosphere.fontSize}
              </span>
              <button
                type="button"
                onClick={() => setFontSize(atmosphere.fontSize + 1)}
                disabled={atmosphere.fontSize >= 5}
                aria-label="Increase text size"
                className="rounded border border-ink/25 p-1 text-ink transition-colors hover:border-ink/60 disabled:opacity-30"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="font-fell text-xs italic text-ink-faded">Parchment</h3>
            <div className="mt-2 flex gap-2">
              {PARCHMENT_ORDER.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setParchment(tone)}
                  aria-pressed={atmosphere.parchment === tone}
                  className={`flex-1 rounded border px-2 py-1.5 text-[10px] leading-tight transition-colors ${
                    atmosphere.parchment === tone
                      ? "border-seal bg-seal/15 text-ink"
                      : "border-ink/25 text-ink-faded hover:border-ink/50"
                  }`}
                >
                  {PARCHMENT_LABELS[tone]}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-5 border-t border-ink/15 pt-3 font-fell text-[11px] italic leading-snug text-ink-faded">
            Your atmosphere is remembered on this device alone — every reader keeps their own
            light.
          </p>
        </div>
      ) : null}
    </div>
  );
}
