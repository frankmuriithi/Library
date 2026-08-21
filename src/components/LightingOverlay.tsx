import { useMemo } from "react";
import { useAtmosphere } from "@/lib/atmosphere";

interface Dust {
  left: string;
  bottom: string;
  size: number;
  duration: number;
  delay: number;
  drift: string;
  opacity: number;
}

export function LightingOverlay() {
  const { atmosphere } = useAtmosphere();

  const dust = useMemo<Dust[]>(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        left: `${(i * 37 + 11) % 100}vw`,
        bottom: `${(i * 13) % 30}vh`,
        size: 2 + ((i * 7) % 3),
        duration: 26 + ((i * 11) % 22),
        delay: -((i * 9) % 30),
        drift: `${((i * 17) % 12) - 6}vw`,
        opacity: 0.25 + ((i * 5) % 10) / 22,
      })),
    [],
  );

  return (
    <>
      <div className={`lighting-overlay lighting-${atmosphere.lighting}`} aria-hidden="true" />
      {atmosphere.lighting === "candlelight" || atmosphere.lighting === "ember" ? (
        <div className="candle-flicker" aria-hidden="true" />
      ) : null}
      <div className="dust-field" aria-hidden="true">
        {dust.map((d, i) => (
          <span
            key={i}
            style={{
              left: d.left,
              bottom: d.bottom,
              width: d.size,
              height: d.size,
              animationDuration: `${d.duration}s`,
              animationDelay: `${d.delay}s`,
              ["--dust-x" as string]: d.drift,
              ["--dust-opacity" as string]: d.opacity,
            }}
          />
        ))}
      </div>
    </>
  );
}
