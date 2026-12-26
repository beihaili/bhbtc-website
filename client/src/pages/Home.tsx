import Footer from "@/components/Footer";
import { AgentModeView } from "@/components/workstation/AgentModeView";
import { ChronicleAndAssets } from "@/components/workstation/ChronicleAndAssets";
import { CommandPalette } from "@/components/workstation/CommandPalette";
import { HeroSection } from "@/components/workstation/HeroSection";
import { MythBusterScorecard } from "@/components/workstation/MythBusterScorecard";
import { OverflowWarRoomSection } from "@/components/workstation/OverflowWarRoomSection";
import { SatoshiArchiveSection } from "@/components/workstation/SatoshiArchiveSection";
import { SatoshiForensicsLab } from "@/components/workstation/SatoshiForensicsLab";
import { SatoshiTopicAtlas } from "@/components/workstation/SatoshiTopicAtlas";
import { Sats4TokensWorkbench } from "@/components/workstation/Sats4TokensWorkbench";
import { TopBar } from "@/components/workstation/TopBar";
import { useWorkstation } from "@/contexts/WorkstationContext";

export default function Home() {
  const { lang, mode } = useWorkstation();

  return (
    <div className="workstation-shell">
      <TopBar />
      <CommandPalette />

      {mode === "agent" ? (
        <main className="flex-1">
          <AgentModeView />
        </main>
      ) : (
        <main className="flex-1">
          <HeroSection />
          <Sats4TokensWorkbench lang={lang} />
          <SatoshiArchiveSection lang={lang} />
          <SatoshiTopicAtlas lang={lang} />
          <MythBusterScorecard lang={lang} />
          <SatoshiForensicsLab lang={lang} />
          <OverflowWarRoomSection lang={lang} />
          <ChronicleAndAssets lang={lang} />
        </main>
      )}

      <Footer />
    </div>
  );
}
