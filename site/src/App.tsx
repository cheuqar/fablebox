import { Navbar } from "./components/Navbar";
import { HeroStage } from "./components/HeroStage";
import { AlgorithmShieldSection } from "./components/AlgorithmShieldSection";
import { BedtimeStarlightSection } from "./components/BedtimeStarlightSection";
import { AiMcpStudioSection } from "./components/AiMcpStudioSection";
import { DeviceShowcaseSection } from "./components/DeviceShowcaseSection";
import { ArchitectureQuickStartSection } from "./components/ArchitectureQuickStartSection";
import { Footer } from "./components/Footer";

export default function App() {
  return (
    <div className="min-h-screen bg-cream-100 text-espresso-900">
      <Navbar />
      <main>
        <HeroStage />
        <AlgorithmShieldSection />
        <BedtimeStarlightSection />
        <AiMcpStudioSection />
        <DeviceShowcaseSection />
        <ArchitectureQuickStartSection />
      </main>
      <Footer />
    </div>
  );
}
