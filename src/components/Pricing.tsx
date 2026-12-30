"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Check, ArrowRight } from "lucide-react";
import {
  SITE_CONFIG,
  type MonitorSizeKey,
  formatINR,
} from "@/lib/config";

const SIZE_KEYS: MonitorSizeKey[] = ["22", "24", "27"];

export function Pricing() {
  const [selectedSize, setSelectedSize] = useState<MonitorSizeKey>("24");
  const active = SITE_CONFIG.pricing[selectedSize];

  return (
    <section id="pricing" className="py-20 sm:py-28">
      <div className="container-xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 text-center sm:mb-14"
        >
          <span className="eyebrow">Pricing</span>
          <h2 className="section-title">Choose your monitor size.</h2>
          <p className="section-lead">
            Simple, transparent pricing. Shipping is included on every size.
          </p>
        </motion.div>

        {/* Interactive Size Selector Preview (22 / 24 / 27) */}
        <div className="glass-card mb-10 overflow-hidden p-6 sm:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="relative flex min-h-[240px] items-center justify-center sm:min-h-[300px]">
              <motion.div
                aria-hidden="true"
                key={`glow-${active.size}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.9 }}
                transition={{ duration: 0.5 }}
                className="pointer-events-none absolute inset-4 rounded-[36px] blur-[55px]"
                style={{ background: active.glow }}
              />
              <motion.div
                animate={{ scale: active.scale }}
                transition={{ type: "spring", stiffness: 220, damping: 24 }}
                className="relative w-full max-w-[460px] overflow-hidden rounded-2xl border border-white/20 bg-black shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={active.size}
                    src={active.image}
                    alt={`AmbiLights preview for ${active.label} monitor`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </AnimatePresence>
              </motion.div>
            </div>

            <div className="text-center lg:text-left">
              <div
                className="mb-6 inline-flex rounded-full border border-white/15 bg-black/50 p-1"
                role="tablist"
                aria-label="Monitor size preview"
              >
                {SIZE_KEYS.map((key) => {
                  const option = SITE_CONFIG.pricing[key];
                  const isActive = key === selectedSize;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedSize(key)}
                      className={`relative min-h-[40px] rounded-full px-5 text-sm font-semibold transition-colors ${
                        isActive ? "text-black" : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="size-pill"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-full bg-white"
                        />
                      )}
                      <span className="relative z-10">{option.label}</span>
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={active.size}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.25 }}
                >
                  <p className="text-sm font-medium text-zinc-400">
                    {active.label} Monitor
                  </p>
                  <p className="mt-1 text-5xl font-bold tracking-[-0.04em] text-white">
                    {formatINR(active.price)}
                  </p>
                  <p className="mt-2 text-sm text-sky-400">{active.note}</p>
                </motion.div>
              </AnimatePresence>

              <div className="mt-6 flex justify-center lg:justify-start">
                <Link
                  href={`/order?size=${active.size}`}
                  className="btn-primary"
                >
                  Order {active.label}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* All 3 Pricing Cards */}
        <div className="grid gap-5 md:grid-cols-3">
          {SIZE_KEYS.map((key, idx) => {
            const option = SITE_CONFIG.pricing[key];
            const isSelected = key === selectedSize;
            return (
              <motion.article
                key={key}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.6,
                  delay: idx * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onMouseEnter={() => setSelectedSize(key)}
                className={`flex flex-col rounded-[28px] border p-8 transition-all duration-300 ${
                  isSelected
                    ? "border-sky-400/50 bg-gradient-to-b from-[#161926] to-[#0f1018] shadow-[0_20px_60px_rgba(56,189,248,0.12)]"
                    : "border-white/10 bg-[#101017] hover:border-white/25"
                }`}
              >
                <span className="text-sm font-semibold text-zinc-400">
                  {option.label} Monitor
                </span>
                <p className="mt-3 text-4xl font-bold tracking-[-0.04em] text-white sm:text-[2.75rem]">
                  {formatINR(option.price)}
                </p>
                <p className="mt-1.5 text-sm text-sky-400">{option.note}</p>

                <ul className="my-7 flex flex-col gap-2.5 text-sm text-zinc-300">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    Fits {option.label} monitors
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    Screen-synced LED backlighting
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    {SITE_CONFIG.policies.warranty}
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-sky-400" aria-hidden="true" />
                    {SITE_CONFIG.policies.delivery}
                  </li>
                </ul>

                <Link
                  href={`/order?size=${option.size}`}
                  className={`mt-auto w-full ${
                    isSelected ? "btn-primary" : "btn-secondary"
                  }`}
                >
                  Order {option.label}
                </Link>
              </motion.article>
            );
          })}
        </div>

        {/* Compatibility Notice */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          role="note"
          className="mt-8 flex items-start gap-4 rounded-[20px] border border-amber-400/35 bg-amber-400/[0.08] p-5 sm:p-6"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-amber-200">
              Compatibility: {SITE_CONFIG.policies.compatibility}
            </h3>
            <p className="mt-1 text-sm text-zinc-300">
              Please make sure your setup is a Windows desktop PC before placing an order.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
