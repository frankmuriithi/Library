import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type LightingMode = "candlelight" | "moonlight" | "golden" | "ember" | "night";
export type ReadingFont = "serif" | "fell" | "garamond";
export type ParchmentTone = "light" | "aged" | "dark";

export interface Atmosphere {
  lighting: LightingMode;
  font: ReadingFont;
  fontSize: number; // 1..5
  parchment: ParchmentTone;
}

const DEFAULT_ATMOSPHERE: Atmosphere = {
  lighting: "candlelight",
  font: "serif",
  fontSize: 3,
  parchment: "aged",
};

const STORAGE_KEY = "library-of-thoughts-atmosphere";

export const LIGHTING_LABELS: Record<LightingMode, string> = {
  candlelight: "Candlelight",
  moonlight: "Moonlight",
  golden: "Golden Hall",
  ember: "Amber Firelight",
  night: "Deep Night",
};

export const FONT_LABELS: Record<ReadingFont, string> = {
  serif: "Cormorant",
  fell: "Old English",
  garamond: "Garamond",
};

export const FONT_CLASSES: Record<ReadingFont, string> = {
  serif: "font-reading-serif",
  fell: "font-reading-fell",
  garamond: "font-reading-garamond",
};

export const FONT_SIZES = ["1.05rem", "1.15rem", "1.28rem", "1.42rem", "1.58rem"];

export const PARCHMENT_LABELS: Record<ParchmentTone, string> = {
  light: "Fresh Vellum",
  aged: "Aged Parchment",
  dark: "Deep Antiquity",
};

interface AtmosphereContextValue {
  atmosphere: Atmosphere;
  setLighting: (l: LightingMode) => void;
  setFont: (f: ReadingFont) => void;
  setFontSize: (s: number) => void;
  setParchment: (p: ParchmentTone) => void;
}

const AtmosphereContext = createContext<AtmosphereContextValue | null>(null);

function loadAtmosphere(): Atmosphere {
  if (typeof window === "undefined") return DEFAULT_ATMOSPHERE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ATMOSPHERE;
    return { ...DEFAULT_ATMOSPHERE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_ATMOSPHERE;
  }
}

export function AtmosphereProvider({ children }: { children: ReactNode }) {
  const [atmosphere, setAtmosphere] = useState<Atmosphere>(DEFAULT_ATMOSPHERE);

  useEffect(() => {
    setAtmosphere(loadAtmosphere());
  }, []);

  useEffect(() => {
    document.documentElement.dataset["lighting"] = atmosphere.lighting;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(atmosphere));
    } catch {
      /* private mode — atmosphere lasts for the session only */
    }
  }, [atmosphere]);

  const setLighting = useCallback(
    (lighting: LightingMode) => setAtmosphere((a) => ({ ...a, lighting })),
    [],
  );
  const setFont = useCallback(
    (font: ReadingFont) => setAtmosphere((a) => ({ ...a, font })),
    [],
  );
  const setFontSize = useCallback(
    (fontSize: number) =>
      setAtmosphere((a) => ({ ...a, fontSize: Math.min(5, Math.max(1, fontSize)) })),
    [],
  );
  const setParchment = useCallback(
    (parchment: ParchmentTone) => setAtmosphere((a) => ({ ...a, parchment })),
    [],
  );

  const value = useMemo(
    () => ({ atmosphere, setLighting, setFont, setFontSize, setParchment }),
    [atmosphere, setLighting, setFont, setFontSize, setParchment],
  );

  return <AtmosphereContext.Provider value={value}>{children}</AtmosphereContext.Provider>;
}

export function useAtmosphere(): AtmosphereContextValue {
  const ctx = useContext(AtmosphereContext);
  if (!ctx) throw new Error("useAtmosphere must be used within AtmosphereProvider");
  return ctx;
}
