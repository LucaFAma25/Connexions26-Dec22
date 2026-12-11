import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, X } from 'lucide-react';
import { FEST_CONFIG, isLinkConfigured, type FestEvent } from '../config/festConfig';
import { MagneticLink } from './MagneticButton';

interface EventDetailModalProps {
  event: FestEvent | null;
  originRect: DOMRect | null;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  originRect,
  onClose,
}: EventDetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const posterStageRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const [rgbFlash, setRgbFlash] = useState(false);

  const posterSrc = event?.posterUrl ?? '';

  const triggerAnimatedClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setEntered(false);

    const stageEl = posterStageRef.current;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (stageEl && originRect && !prefersReduced) {
      const currentRect = stageEl.getBoundingClientRect();
      const dx =
        originRect.left + originRect.width / 2 - (currentRect.left + currentRect.width / 2);
      const dy =
        originRect.top + originRect.height / 2 - (currentRect.top + currentRect.height / 2);
      const sx = originRect.width / Math.max(currentRect.width, 1);
      const sy = originRect.height / Math.max(currentRect.height, 1);

      setRgbFlash(true);
      stageEl.style.transition = 'transform 360ms cubic-bezier(0.32, 0.72, 0, 1)';
      stageEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;

      window.setTimeout(() => {
        closingRef.current = false;
        setClosing(false);
        setRgbFlash(false);
        onClose();
      }, 370);
    } else {
      closingRef.current = false;
      setClosing(false);
      onClose();
    }
  }, [originRect, onClose]);

  useEffect(() => {
    if (!event) return;
    closingRef.current = false;
    setClosing(false);
    setEntered(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Shared-element FLIP animation emerging from the clicked circular ring poster
    const stageEl = posterStageRef.current;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (stageEl && originRect && !prefersReduced) {
      const targetRect = stageEl.getBoundingClientRect();
      const dx = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
      const dy = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
      const sx = originRect.width / Math.max(targetRect.width, 1);
      const sy = originRect.height / Math.max(targetRect.height, 1);

      stageEl.style.transition = 'none';
      stageEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
      setRgbFlash(true);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          stageEl.style.transition = 'transform 480ms cubic-bezier(0.16, 1, 0.3, 1)';
          stageEl.style.transform = 'translate3d(0, 0, 0) scale(1, 1)';
          setEntered(true);
          window.setTimeout(() => setRgbFlash(false), 380);
        });
      });
    } else {
      requestAnimationFrame(() => setEntered(true));
    }

    closeButtonRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerAnimatedClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [event, originRect, triggerAnimatedClose]);

  if (!event) return null;

  const formEnabled = isLinkConfigured(event.registrationFormUrl);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
      data-testid="event-detail-modal"
      className={`fixed inset-0 z-[90] overflow-y-auto transition-colors duration-300 ${
        closing ? 'bg-[#05070C]/30' : 'bg-[#05070C]'
      }`}
    >
      {/* Top Bar Inside Editorial Event Detail */}
      <div
        className={`sticky top-0 z-20 bg-[#070910]/95 border-b border-white/10 px-6 py-4 flex items-center justify-between gap-4 transition-opacity duration-200 ${
          closing ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex items-center gap-3 font-mono-tabular text-xs tracking-[0.2em] text-slate-400">
          <span className="text-[#FFD100]">{event.code}</span>
          <span aria-hidden="true">/</span>
          <span>{event.discipline.toUpperCase()}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            /
          </span>
          <span className="hidden sm:inline">{FEST_CONFIG.eventDate}</span>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={triggerAnimatedClose}
          aria-label="Close event details and return to carousel"
          className="inline-flex items-center gap-2 px-4 py-2 border border-white/20 text-white hover:border-[#FFD100] hover:text-[#FFD100] transition-colors font-display text-sm font-bold tracking-[0.16em] cursor-pointer"
        >
          <span>CLOSE</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Editorial 2-Column Dossier Layout */}
      <div className="max-w-6xl mx-auto px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Shared-Element Poster Emerging From & Returning To Circular Ring */}
        <div className="lg:col-span-5">
          <div
            ref={posterStageRef}
            className="w-full aspect-[3/4] border border-white/15 bg-[#0A0E1B] overflow-hidden will-change-transform"
            style={{
              boxShadow: rgbFlash
                ? '-4px 0 24px rgba(225,6,0,0.45), 4px 0 24px rgba(37,99,235,0.45)'
                : '0 24px 64px rgba(0,0,0,0.65)',
            }}
          >
            {posterSrc ? (
              <img
                src={posterSrc}
                alt={`${event.title} official poster`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8">
                <span className="font-display text-4xl font-extrabold text-white">
                  {event.title}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Exact Event Summary, Rules, Participation Format, Coordinators & Registration */}
        <div
          className={`lg:col-span-7 transition-all duration-300 ${
            entered && !closing ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <p className="font-mono-tabular text-xs tracking-[0.22em] text-[#E10600]">
            {event.discipline.toUpperCase()} · {FEST_CONFIG.name}
          </p>
          <h2
            id="event-detail-title"
            className="font-display text-5xl sm:text-6xl font-extrabold tracking-[0.02em] text-white mt-2 leading-[0.95]"
          >
            {event.title}
          </h2>

          <p className="mt-5 text-base text-slate-200 leading-relaxed">{event.summary}</p>

          {/* Format & Schedule Metadata */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-y border-white/10">
            <div>
              <p className="font-mono-tabular text-[11px] tracking-[0.2em] text-slate-400">
                PARTICIPATION FORMAT
              </p>
              <p className="text-sm font-medium text-white mt-1.5">
                {event.participationFormat}
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-[11px] tracking-[0.2em] text-slate-400">
                RACE STRUCTURE &amp; DATE
              </p>
              <p className="text-sm font-medium text-white mt-1.5">
                {event.durationOrRounds}
              </p>
            </div>
          </div>

          {/* Rules from Rulebook */}
          <div className="mt-8">
            <h3 className="font-display text-2xl font-bold tracking-[0.08em] text-[#FFD100]">
              OFFICIAL RULES &amp; GUIDELINES
            </h3>
            <ol className="mt-4 space-y-3">
              {event.rules.map((rule, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-4 text-sm sm:text-base text-slate-300 leading-relaxed"
                >
                  <span className="font-mono-tabular text-xs text-[#E10600] mt-1 shrink-0">
                    0{idx + 1}
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Approved Event Coordinators */}
          <div className="mt-8 pt-6 border-t border-white/10">
            <h3 className="font-display text-2xl font-bold tracking-[0.08em] text-white">
              EVENT COORDINATORS
            </h3>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {event.coordinators.map((coord, idx) => (
                <div key={idx} className="p-4 border border-white/10 bg-[#0B1020]">
                  <p className="font-display text-xl font-bold tracking-wide text-white">
                    {coord.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{coord.role}</p>
                  {coord.contact && (
                    <a
                      href={`tel:${coord.contact}`}
                      className="inline-block font-mono-tabular text-xs text-[#FFD100] hover:underline mt-2"
                    >
                      {coord.contact}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Registration CTA */}
          <div className="mt-10 flex flex-col sm:flex-row sm:items-center gap-4">
            {formEnabled ? (
              <MagneticLink
                href={event.registrationFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-[#E10600] hover:bg-[#C70500] text-white font-display text-lg font-bold tracking-[0.16em] transition-colors whitespace-nowrap"
              >
                <span>REGISTER NOW</span>
                <ArrowUpRight className="w-5 h-5" />
              </MagneticLink>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-white/[0.06] border border-white/15 text-slate-400 font-display text-lg font-bold tracking-[0.16em] cursor-not-allowed whitespace-nowrap"
              >
                <span>REGISTER NOW — LINK PENDING</span>
              </button>
            )}
            <p className="text-xs text-slate-400">
              {formEnabled
                ? 'Opens the official Google Form for this event.'
                : 'Registration opens once the official event form link is published by Luca Fama.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
