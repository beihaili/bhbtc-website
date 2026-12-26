import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type WorkstationLang = "zh" | "en";
export type WorkstationMode = "human" | "agent";

interface WorkstationContextValue {
  lang: WorkstationLang;
  setLang: (lang: WorkstationLang) => void;
  toggleLang: () => void;
  mode: WorkstationMode;
  setMode: (mode: WorkstationMode) => void;
  toggleMode: () => void;
  paletteOpen: boolean;
  setPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  jumpToSection: (sectionId: string, archiveQuery?: string) => void;
}

const WorkstationContext = createContext<WorkstationContextValue | undefined>(
  undefined
);

const LANG_STORAGE_KEY = "bhbtc-workstation-lang";

function getInitialLang(): WorkstationLang {
  if (typeof window === "undefined") return "zh";
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    return stored === "en" ? "en" : "zh";
  } catch {
    return "zh";
  }
}

function persistLang(next: WorkstationLang): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch {
    // Ignore storage access errors (private mode / blocked storage)
  }
}

function getInitialMode(): WorkstationMode {
  if (typeof window === "undefined") return "human";
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "agent" || window.location.hash === "#agent") {
      return "agent";
    }
  } catch {
    // ignore
  }
  return "human";
}

export function WorkstationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<WorkstationLang>(getInitialLang);
  const [mode, setMode] = useState<WorkstationMode>(getInitialMode);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const setLang = useCallback((next: WorkstationLang) => {
    setLangState(next);
    persistLang(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState(prev => {
      const next: WorkstationLang = prev === "zh" ? "en" : "zh";
      persistLang(next);
      return next;
    });
  }, []);

  const toggleMode = useCallback(() => {
    setMode(prev => (prev === "human" ? "agent" : "human"));
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    }
  }, [lang]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const jumpToSection = useCallback(
    (sectionId: string, archiveQuery?: string) => {
      const cleanId = sectionId.replace(/^#/, "");
      const targetHash =
        cleanId === "archive" && archiveQuery
          ? `#archive?q=${encodeURIComponent(archiveQuery)}`
          : `#${cleanId}`;

      const scrollNow = () => {
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        } else {
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        }
        const el = document.getElementById(cleanId);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      };

      if (mode !== "human") {
        setMode("human");
        window.setTimeout(scrollNow, 60);
      } else {
        scrollNow();
      }
    },
    [mode]
  );

  return (
    <WorkstationContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        mode,
        setMode,
        toggleMode,
        paletteOpen,
        setPaletteOpen,
        jumpToSection,
      }}
    >
      {children}
    </WorkstationContext.Provider>
  );
}

export function useWorkstation() {
  const ctx = useContext(WorkstationContext);
  if (!ctx) {
    throw new Error("useWorkstation must be used within WorkstationProvider");
  }
  return ctx;
}
