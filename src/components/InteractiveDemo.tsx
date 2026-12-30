"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SITE_CONFIG } from "@/lib/config";

export function InteractiveDemo() {
  const [selectedId, setSelectedId] = useState(SITE_CONFIG.demoScenes[0].id);
  const current =
    SITE_CONFIG.demoScenes.find((s) => s.id === selectedId) ??
    SITE_CONFIG.demoScenes[0];

  return (
    <section
      id="demo"
      className="relative border-y border-white/10 bg-[#0b0b10] py-20 sm:py-28"
    >
      <div className="container-xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 text-center sm:mb-12"
        >
          <span className="eyebrow">Interactive Demo</span>
          <h2 className="section-title">Tap a scene. Watch it glow.</h2>
          <p className="section-lead">
            Switch between scenes below to preview how the ambient wall glow adapts behind your monitor.
          </p>
          <span className="mt-4 inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1 text-xs font-medium tracking-wide text-zinc-300">
            Simulated preview
          </span>
        </motion.div>

        <div className="mx-auto max-w-4xl">
          {/* Interactive Scene Buttons */}
          <div
            className="mb-8 flex flex-wrap justify-center gap-2.5"
            role="group"
            aria-label="Simulated scene selector"
          >
            {SITE_CONFIG.demoScenes.map((scene) => {
              const active = scene.id === current.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => setSelectedId(scene.id)}
                  className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-5 text-sm font-medium transition-all duration-300 ${
                    active
                      ? "border-white/60 bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.16)]"
                      : "border-white/15 bg-white/[0.04] text-zinc-300 hover:border-white/30 hover:bg-white/[0.08]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${scene.leftGlow}, ${scene.rightGlow})`,
                    }}
                  />
                  {scene.label}
                </button>
              );
            })}
          </div>

          {/* Simulated Wall & Monitor Stage */}
          <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#050507] p-6 sm:p-12">
            {/* Simulated wall glow left */}
            <motion.div
              aria-hidden="true"
              animate={{ backgroundColor: current.leftGlow }}
              transition={{ duration: 0.65, ease: "easeInOut" }}
              className="pointer-events-none absolute -left-16 top-1/2 h-[320px] w-[320px] -translate-y-1/2 rounded-full opacity-55 blur-[90px]"
            />
            {/* Simulated wall glow right */}
            <motion.div
              aria-hidden="true"
              animate={{ backgroundColor: current.rightGlow }}
              transition={{ duration: 0.65, ease: "easeInOut" }}
              className="pointer-events-none absolute -right-16 top-1/2 h-[320px] w-[320px] -translate-y-1/2 rounded-full opacity-55 blur-[90px]"
            />

            <div className="relative mx-auto max-w-2xl">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] border border-white/25 bg-black shadow-[0_28px_70px_rgba(0,0,0,0.9)]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={current.id}
                    src={current.image}
                    alt={current.alt}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full w-full object-cover"
                  />
                </AnimatePresence>
              </div>
              {/* Subtle stand silhouette */}
              <div
                aria-hidden="true"
                className="mx-auto h-5 w-12 bg-gradient-to-b from-zinc-700 to-zinc-900"
              />
              <div
                aria-hidden="true"
                className="mx-auto h-1.5 w-36 rounded-full bg-zinc-800"
              />
            </div>

            <p className="relative mt-6 text-center text-xs text-zinc-500">
              Simulated preview &middot; Showing: {current.label}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
