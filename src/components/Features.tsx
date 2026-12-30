"use client";

import { motion } from "framer-motion";
import { SITE_CONFIG } from "@/lib/config";

export function Features() {
  return (
    <section id="features" className="py-20 sm:py-28">
      <div className="container-xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-14 text-center sm:mb-20"
        >
          <span className="eyebrow">Features</span>
          <h2 className="section-title">
            Made for everything on your screen.
          </h2>
          <p className="section-lead">
            A premium product at the best price — whether you’re gaming, watching movies, or working.
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {SITE_CONFIG.featureCards.map((feature, index) => (
            <motion.article
              key={feature.id}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.65,
                delay: index * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-[#101017] transition-all duration-500 hover:-translate-y-1 hover:border-white/25"
            >
              {/* Subtle glow on hover */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-px rounded-[28px] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${feature.glowPrimary}, transparent 68%)`,
                }}
              />

              <div className="relative overflow-hidden">
                <img
                  src={feature.image}
                  alt={feature.alt}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>

              <div className="relative p-7">
                <span
                  className="mb-2 inline-block text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: feature.accentHex }}
                >
                  {feature.eyebrow}
                </span>
                <h3 className="text-2xl font-bold tracking-tight text-white">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  {feature.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
