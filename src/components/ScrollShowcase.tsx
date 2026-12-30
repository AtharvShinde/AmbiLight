"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SITE_CONFIG } from "@/lib/config";

gsap.registerPlugin(ScrollTrigger);

/**
 * Signature GSAP ScrollTrigger section:
 * Uses native CSS `position: sticky` inside a tall scroll track so GSAP NEVER
 * reparents DOM nodes with `.pin-spacer` (which caused React 19's `removeChild`
 * crash during Next.js App Router client-side navigation).
 * ScrollTrigger scrubs progress across the track to transition from
 * Gaming -> Movies -> Work with matching wall glow.
 */
export function ScrollShowcase() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scenes = SITE_CONFIG.scenes;

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();

    mm.add(
      "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
      () => {
        const trigger = ScrollTrigger.create({
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.4,
          onUpdate: (self) => {
            const next = Math.min(
              scenes.length - 1,
              Math.floor(self.progress * scenes.length)
            );
            setActiveIndex(next);
          },
        });

        return () => {
          trigger.kill();
        };
      }
    );

    return () => {
      mm.revert();
    };
  }, [scenes.length]);

  const activeScene = scenes[activeIndex];

  return (
    <section
      id="story"
      ref={trackRef}
      className="relative bg-[#050507] py-20 lg:h-[260vh] lg:py-0"
    >
      <div className="lg:sticky lg:top-0 lg:flex lg:min-h-screen lg:items-center">
        {/* Dynamic wall glow synced to the active scene */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden transition-all duration-700"
          style={{
            background: `radial-gradient(circle at 28% 52%, ${activeScene.glowPrimary}, transparent 42%), radial-gradient(circle at 74% 48%, ${activeScene.glowSecondary}, transparent 42%)`,
            opacity: 0.42,
          }}
        />

        <div className="container-xl relative z-10 w-full">
          <div className="mb-10 text-center lg:mb-12">
            <span className="eyebrow">Signature Sync</span>
            <h2 className="section-title">One monitor. Every mood.</h2>
            <p className="mt-3 text-sm text-zinc-400">
              <span className="hidden lg:inline">
                Scroll to shift from Gaming to Movies to Work.
              </span>
              <span className="lg:hidden">
                Tap a mode to watch the wall glow shift.
              </span>
            </p>
          </div>

          {/* Mode selector pills */}
          <div
            className="mb-8 flex justify-center gap-2"
            role="tablist"
            aria-label="Monitor modes"
          >
            {scenes.map((scene, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(idx)}
                  className={`min-h-[40px] rounded-full px-5 text-sm font-semibold transition-all duration-300 ${
                    isActive
                      ? "bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.2)]"
                      : "border border-white/15 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]"
                  }`}
                >
                  {scene.eyebrow}
                </button>
              );
            })}
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:gap-12">
            {/* Pinned Monitor Frame with Cross-Fading Images & Glow */}
            <div className="relative mx-auto w-full max-w-[780px]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 rounded-[36px] blur-[50px] transition-all duration-700"
                style={{
                  background: `linear-gradient(125deg, ${activeScene.glowPrimary}, ${activeScene.glowSecondary})`,
                }}
              />

              <div className="relative aspect-[16/10] overflow-hidden rounded-[22px] border border-white/20 bg-black shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:rounded-[28px]">
                {scenes.map((scene, idx) => (
                  <img
                    key={scene.id}
                    src={scene.image}
                    alt={scene.alt}
                    loading="lazy"
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                      idx === activeIndex ? "opacity-100" : "opacity-0"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Matching Story Copy */}
            <div className="text-center lg:text-left">
              <span
                className="mb-3 inline-block text-xs font-semibold uppercase tracking-[0.18em] transition-colors duration-500"
                style={{ color: activeScene.accentHex }}
              >
                0{activeIndex + 1} / 03 &middot; {activeScene.eyebrow}
              </span>
              <h3 className="text-2xl font-bold leading-tight tracking-[-0.03em] text-white sm:text-4xl">
                {activeScene.title}
              </h3>
              <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-zinc-400 lg:mx-0">
                {activeScene.description}
              </p>

              {/* Minimal progress rail */}
              <div className="mx-auto mt-8 flex max-w-[200px] gap-2 lg:mx-0">
                {scenes.map((scene, idx) => (
                  <span
                    key={scene.id}
                    className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"
                  >
                    <span
                      className="block h-full origin-left rounded-full transition-transform duration-500"
                      style={{
                        backgroundColor: scene.accentHex,
                        transform: idx <= activeIndex ? "scaleX(1)" : "scaleX(0)",
                      }}
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
