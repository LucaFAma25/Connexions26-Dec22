import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { FEST_CONFIG, isLinkConfigured } from '../config/festConfig';
import { CollegeLogo, LucaFamaLogo } from './BrandMarks';

interface NavbarProps {
  onSelectEvent: (eventIndex: number) => void;
  onJumpToSchedule: () => void;
  onJumpToTop: () => void;
}

export function Navbar({
  onSelectEvent,
  onJumpToSchedule,
  onJumpToTop,
}: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const rulebookEnabled = isLinkConfigured(FEST_CONFIG.links.rulebookDriveUrl);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handlePickEvent = (idx: number) => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    onSelectEvent(idx);
  };

  const handleScheduleClick = () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    onJumpToSchedule();
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#07080B]/95 border-b border-white/10">
      <div className="w-full h-16 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
        {/* Extreme top-left: Persistent College Logo */}
        <button
          type="button"
          onClick={onJumpToTop}
          aria-label="DG Vaishnav College — Scroll to top"
          className="shrink-0 flex items-center py-1 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <CollegeLogo compact />
        </button>

        {/* Center: Primary Motorsport Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium tracking-[0.12em] text-slate-200"
        >
          {/* EVENTS (08) Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              onClick={() => setDropdownOpen((o) => !o)}
              className="nav-link-trace inline-flex items-center gap-1.5 py-2 text-slate-100 hover:text-[#FFD100] transition-colors whitespace-nowrap shrink-0 cursor-pointer font-display text-base font-bold tracking-[0.14em]"
            >
              <span>EVENTS (08)</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  dropdownOpen ? 'rotate-180 text-[#E10600]' : 'text-slate-400'
                }`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                aria-label="All eight events"
                className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-[360px] bg-[#0A0E1A] border border-white/15 shadow-2xl p-2"
              >
                <div className="h-[2px] w-full bg-gradient-to-r from-[#E10600] via-[#1D4ED8] to-[#FFD100] mb-2" />
                <ul className="divide-y divide-white/[0.06]">
                  {FEST_CONFIG.events.map((ev, idx) => (
                    <li key={ev.id} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handlePickEvent(idx)}
                        className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.06] transition-colors group cursor-pointer"
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className="font-mono-tabular text-xs text-slate-500 group-hover:text-[#FFD100]">
                            0{ev.index}
                          </span>
                          <span className="font-display text-base font-bold tracking-[0.08em] text-white group-hover:text-[#FFD100] truncate">
                            {ev.title}
                          </span>
                        </span>
                        <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                          {ev.discipline}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* RULEBOOK Drive link */}
          {rulebookEnabled ? (
            <a
              href={FEST_CONFIG.links.rulebookDriveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nav-link-trace inline-flex items-center gap-1 py-2 text-slate-100 hover:text-[#FFD100] transition-colors whitespace-nowrap shrink-0 font-display text-base font-bold tracking-[0.14em]"
            >
              <span>RULEBOOK</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#E10600]" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              title="Rulebook Google Drive link will activate once configured in festConfig.ts"
              className="inline-flex items-center gap-1.5 py-2 text-slate-500 cursor-not-allowed whitespace-nowrap shrink-0 font-display text-base font-bold tracking-[0.14em]"
            >
              <span>RULEBOOK</span>
              <span className="font-mono-tabular text-[10px] tracking-[0.1em] text-slate-600">
                (TBA)
              </span>
            </button>
          )}

          {/* RACE SCHEDULE */}
          <button
            type="button"
            onClick={handleScheduleClick}
            className="nav-link-trace py-2 text-slate-100 hover:text-[#FFD100] transition-colors whitespace-nowrap shrink-0 cursor-pointer font-display text-base font-bold tracking-[0.14em]"
          >
            RACE SCHEDULE
          </button>
        </nav>

        {/* Extreme top-right: Mobile menu button + Persistent Luca Fama Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 border border-white/15 text-slate-100 hover:border-[#FFD100] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onJumpToTop}
            aria-label="Luca Fama — Scroll to top"
            className="shrink-0 flex items-center py-1 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <LucaFamaLogo compact />
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0A0E1A] border-t border-white/10 px-5 py-5 max-h-[82vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="font-display text-sm font-bold tracking-[0.16em] text-[#FFD100]">
              EVENTS (08)
            </span>
            <span className="font-mono-tabular text-xs text-slate-400">
              {FEST_CONFIG.eventDateShort}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1 py-3">
            {FEST_CONFIG.events.map((ev, idx) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => handlePickEvent(idx)}
                className="w-full py-2.5 px-2 flex items-center justify-between text-left hover:bg-white/[0.05] cursor-pointer"
              >
                <span className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs text-slate-500">
                    0{ev.index}
                  </span>
                  <span className="font-display text-lg font-bold tracking-[0.08em] text-white">
                    {ev.title}
                  </span>
                </span>
                <span className="text-xs text-slate-400">{ev.discipline}</span>
              </button>
            ))}
          </div>

          <div className="pt-4 mt-2 border-t border-white/10 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleScheduleClick}
              className="w-full py-3 px-4 bg-[#E10600] text-white font-display text-base font-bold tracking-[0.14em] text-center cursor-pointer"
            >
              RACE SCHEDULE
            </button>
            {rulebookEnabled ? (
              <a
                href={FEST_CONFIG.links.rulebookDriveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 border border-white/20 text-white font-display text-base font-bold tracking-[0.14em] text-center inline-flex items-center justify-center gap-2"
              >
                <span>OPEN RULEBOOK</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="w-full py-3 px-4 border border-white/10 text-slate-500 font-display text-base font-bold tracking-[0.14em] text-center cursor-not-allowed"
              >
                RULEBOOK (LINK PENDING)
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
