import { useCallback, useState } from 'react';
import { type FestEvent } from './config/festConfig';
import { Navbar } from './components/Navbar';
import { LightsOutPreloader } from './components/LightsOutPreloader';
import { ParticleHero } from './components/ParticleHero';
import { HyperspaceTunnel } from './components/HyperspaceTunnel';
import { CircularEventCarousel } from './components/CircularEventCarousel';
import { EventDetailModal } from './components/EventDetailModal';
import { AgenticBuildSections } from './components/AgenticBuildSections';
import { ManagementFaculty } from './components/ManagementFaculty';
import { ChequeredFlagFinale } from './components/ChequeredFlagFinale';
import { AerodynamicField } from './components/AerodynamicField';
import { RacetrackProgress } from './components/RacetrackProgress';
import { SectionBridge } from './components/SectionBridge';

export default function App() {
  const [heroAssetsReady, setHeroAssetsReady] = useState(false);
  const [lightsOutDone, setLightsOutDone] = useState(false);
  const [selectedEventIndex, setSelectedEventIndex] = useState(0);
  const [activeDetailEvent, setActiveDetailEvent] = useState<FestEvent | null>(null);
  const [detailOriginRect, setDetailOriginRect] = useState<DOMRect | null>(null);

  const handleHeroReady = useCallback(() => {
    setHeroAssetsReady(true);
  }, []);

  const handleLightsOutComplete = useCallback(() => {
    setLightsOutDone(true);
  }, []);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleNavbarSelectEvent = useCallback(
    (eventIndex: number) => {
      setSelectedEventIndex(eventIndex);
      scrollToSection('events');
    },
    [scrollToSection],
  );

  const handleOpenEventDetail = useCallback(
    (event: FestEvent, originRect: DOMRect | null = null) => {
      setDetailOriginRect(originRect);
      setActiveDetailEvent(event);
    },
    [],
  );

  const handleCloseEventDetail = useCallback(() => {
    setActiveDetailEvent(null);
    setDetailOriginRect(null);
  }, []);

  const handleJumpToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div
      data-app-ready={lightsOutDone ? 'true' : 'false'}
      className="min-h-screen bg-[#07080B] text-[#F1F5F9]"
    >
      {/* Global Aerodynamic Cursor Slipstream, Scroll-Velocity Streaks & Living Idle Atmosphere */}
      <AerodynamicField />

      {/* Minimal Floating F1 Circuit Progress Indicator & Sector Jump HUD */}
      <RacetrackProgress />

      {/* 2. Lights Out 5-Light F1 Preloader */}
      <LightsOutPreloader
        assetsReady={heroAssetsReady}
        onComplete={handleLightsOutComplete}
      />

      {/* 1. Persistent Navigation Bar */}
      <Navbar
        onSelectEvent={handleNavbarSelectEvent}
        onJumpToSchedule={() => scrollToSection('schedule')}
        onJumpToTop={handleJumpToTop}
      />

      <main>
        {/* 3. Particle Disintegration Hero */}
        <ParticleHero
          onAssetsReady={handleHeroReady}
          onEnterGrid={() => scrollToSection('hyperspace')}
        />

        <SectionBridge
          variant="particle-stream"
          fromLabel="SECTOR 00 · PARTICLE FIELD"
          toLabel="SECTOR 01 · HYPERSPACE ARCHIVE"
        />

        {/* 4. Scroll-Controlled 3D Hyperspace Tunnel */}
        <HyperspaceTunnel />

        <SectionBridge
          variant="liquid-chrome"
          fromLabel="SECTOR 01 · ARCHIVE EXIT"
          toLabel="SECTOR 02 · 3D EVENT RING"
        />

        {/* 5. Horizontal 3D Circular Event Carousel */}
        <CircularEventCarousel
          selectedIndex={selectedEventIndex}
          onSelectIndex={setSelectedEventIndex}
          onOpenEventDetail={handleOpenEventDetail}
        />

        <SectionBridge
          variant="wireframe-explode"
          fromLabel="SECTOR 02 · EVENT RING"
          toLabel="SECTOR 03 · RACE SCHEDULE"
        />

        {/* 6. Scroll-Driven Race Schedule Particle Morph, Regulations & Head Co-ordinators Rift */}
        <AgenticBuildSections />

        <SectionBridge
          variant="dimensional-rift"
          fromLabel="SECTOR 05 · HEAD CO-ORDINATORS"
          toLabel="SECTOR 06 · LEADERSHIP"
        />

        {/* 7. Management and Faculty 3D Vertical Strip Fragmentation & Alignment */}
        <ManagementFaculty />

        <SectionBridge
          variant="liquid-chrome"
          fromLabel="SECTOR 06 · LEADERSHIP"
          toLabel="SECTOR 07 · CHEQUERED FINALE"
        />
      </main>

      {/* 8. Animated Assembling Chequered Flag -> Particle Logo Reconstruction Finale */}
      <ChequeredFlagFinale onBackToTop={handleJumpToTop} />

      {/* Bidirectional Shared-Element Editorial Event Detail Overlay */}
      <EventDetailModal
        event={activeDetailEvent}
        originRect={detailOriginRect}
        onClose={handleCloseEventDetail}
      />
    </div>
  );
}
