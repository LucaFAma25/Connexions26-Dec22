import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FEST_CONFIG, type FacultyProfile } from '../config/festConfig';

gsap.registerPlugin(ScrollTrigger);

const STRIP_INDICES = [0, 1, 2, 3, 4, 5];

function ProfileCard({
  profile,
  accent,
}: {
  profile: FacultyProfile;
  accent: 'ferrari' | 'bull';
}) {
  const hasPhoto = Boolean(profile.photoUrl && profile.photoUrl.trim().length > 0);

  return (
    <article
      data-faculty-card="true"
      className="group relative h-full flex flex-col justify-center overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B0C0F] px-6 py-7 sm:py-8 transition-colors duration-300 hover:border-white/25"
      style={{ perspective: '900px' }}
    >
      {/* 6 Independent 3D Vertical Strips (slices portrait when photoUrl exists, or brushed carbon planes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-6"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {STRIP_INDICES.map((stripIdx) => {
          const dir = stripIdx % 2 === 0 ? -1 : 1;
          const initY = dir * (22 + stripIdx * 7);
          const initRotY = dir * (18 + stripIdx * 4);
          const bgPosX = `${(stripIdx / (STRIP_INDICES.length - 1)) * 100}%`;

          return (
            <div
              key={stripIdx}
              data-strip-3d="true"
              data-init-y={initY}
              data-init-roty={initRotY}
              className="relative h-full border-r border-white/[0.03] last:border-r-0"
              style={
                hasPhoto
                  ? {
                      backgroundImage: `url("${profile.photoUrl}")`,
                      backgroundSize: `${STRIP_INDICES.length * 100}% 100%`,
                      backgroundPosition: `${bgPosX} center`,
                      backgroundRepeat: 'no-repeat',
                      opacity: 0.32,
                    }
                  : {
                      background:
                        stripIdx % 2 === 0
                          ? 'linear-gradient(180deg, rgba(16,24,48,0.52) 0%, rgba(11,12,15,0.92) 100%)'
                          : 'linear-gradient(180deg, rgba(12,15,24,0.45) 0%, rgba(11,12,15,0.96) 100%)',
                    }
              }
            />
          );
        })}
      </div>

      {/* Dramatic Restrained Ferrari-Red & Red Bull-Blue Rim Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] opacity-75"
        style={{
          background:
            accent === 'ferrari'
              ? 'linear-gradient(90deg, transparent 5%, #E10600 45%, #1D4ED8 85%, transparent 95%)'
              : 'linear-gradient(90deg, transparent 5%, #1D4ED8 35%, #FFD100 72%, transparent 95%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 w-48 h-20 rounded-full opacity-20 group-hover:opacity-40 transition-opacity duration-500"
        style={{
          background:
            accent === 'ferrari'
              ? 'radial-gradient(circle, rgba(225,6,0,0.65) 0%, transparent 70%)'
              : 'radial-gradient(circle, rgba(29,78,216,0.75) 0%, transparent 70%)',
        }}
      />

      {/* Dignified Centered Editorial Typography */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        <h3
          data-kinetic-name="true"
          className="text-lg sm:text-[1.35rem] font-bold tracking-[0.015em] text-white leading-snug"
        >
          {profile.name}
        </h3>
        <p
          data-kinetic-role="true"
          className={
            profile.italicDesignation
              ? 'mt-1.5 text-base sm:text-[1.1rem] italic font-medium tracking-[0.02em] text-[#E8D258]'
              : 'mt-2 text-sm sm:text-[0.95rem] font-normal text-neutral-400'
          }
        >
          {profile.designation}
        </p>
        {profile.departmentLine && (
          <p
            data-kinetic-dept="true"
            className="mt-1.5 text-xs sm:text-[0.92rem] font-normal tracking-[0.01em] text-neutral-200 leading-snug"
          >
            {profile.departmentLine}
          </p>
        )}
      </div>
    </article>
  );
}

export function ManagementFaculty() {
  const sectionRef = useRef<HTMLElement>(null);

  const leadership = FEST_CONFIG.managementAndFaculty.filter(
    (profile) => profile.group === 'leadership',
  );
  const facultyCoordinators = FEST_CONFIG.managementAndFaculty.filter(
    (profile) => profile.group === 'faculty',
  );

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('[data-faculty-card]');

      cards.forEach((card, cardIdx) => {
        const strips = Array.from(card.querySelectorAll<HTMLElement>('[data-strip-3d]'));
        const nameEl = card.querySelector<HTMLElement>('[data-kinetic-name]');
        const roleEl = card.querySelector<HTMLElement>('[data-kinetic-role]');
        const deptEl = card.querySelector<HTMLElement>('[data-kinetic-dept]');

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: 'top 94%',
            end: 'top 56%',
            scrub: 0.5,
          },
        });

        strips.forEach((strip, sIdx) => {
          const initY = Number(strip.dataset.initY || 24);
          const initRotY = Number(strip.dataset.initRoty || 20);
          tl.fromTo(
            strip,
            { yPercent: initY, rotateY: initRotY, z: -36, opacity: 0.2 },
            { yPercent: 0, rotateY: 0, z: 0, opacity: 1, ease: 'power2.out', duration: 0.7 },
            sIdx * 0.03 + cardIdx * 0.02,
          );
        });

        if (nameEl) {
          tl.fromTo(
            nameEl,
            { y: 18, letterSpacing: '0.09em', opacity: 0.15 },
            { y: 0, letterSpacing: '0.015em', opacity: 1, ease: 'power3.out', duration: 0.55 },
            0.12,
          );
        }

        if (roleEl) {
          tl.fromTo(
            roleEl,
            { y: 10, opacity: 0.1 },
            { y: 0, opacity: 1, ease: 'power2.out', duration: 0.45 },
            0.22,
          );
        }

        if (deptEl) {
          tl.fromTo(
            deptEl,
            { y: 8, opacity: 0.1 },
            { y: 0, opacity: 1, ease: 'power2.out', duration: 0.45 },
            0.28,
          );
        }
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="faculty"
      ref={sectionRef}
      data-testid="section-faculty"
      aria-label="Institutional Leadership and Faculty Co-ordinators"
      className="relative py-20 sm:py-28 px-6 bg-[#07080B]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Top Row: 3 Equal-Width Leadership Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {leadership.map((profile, idx) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              accent={idx === 1 ? 'ferrari' : 'bull'}
            />
          ))}
        </div>

        {/* Centered Yellow Subheading */}
        <h2 className="mt-12 sm:mt-14 mb-7 sm:mb-8 text-center font-mono-tabular text-sm sm:text-base font-bold tracking-[0.14em] text-[#F5C400] uppercase">
          FACULTY CO-ORDINATORS
        </h2>

        {/* Bottom Row: 2 Centered Cards Matching Top-Row Card Width */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-5 sm:gap-6">
          {facultyCoordinators.map((profile, idx) => (
            <div
              key={profile.id}
              className={idx === 0 ? 'md:col-span-2 md:col-start-2' : 'md:col-span-2'}
            >
              <ProfileCard profile={profile} accent={idx === 0 ? 'ferrari' : 'bull'} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
