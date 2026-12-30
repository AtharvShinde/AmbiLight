"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { SITE_CONFIG, formatINR } from "@/lib/config";

const HEADLINE_LINES = ["Your screen,", "beyond its edges."];

export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-x-clip pb-20 pt-28 text-center sm:pb-28 sm:pt-36"
    >
      {/* Slowly drifting ambient backlight behind the hero */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.8, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute left-1/2 top-[22%] h-[420px] w-[min(1040px,130vw)] -translate-x-1/2"
      >
        <div
          className="hero-glow-drift h-full w-full rounded-full blur-[80px] sm:blur-[100px]"
          style={{
            background:
              "radial-gradient(circle at 22% 52%, rgba(168,85,247,0.45), transparent 52%), radial-gradient(circle at 52% 38%, rgba(56,189,248,0.4), transparent 50%), radial-gradient(circle at 80% 56%, rgba(245,158,11,0.34), transparent 52%)",
          }}
        />
      </motion.div>

      <div className="container-xl relative z-10">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="eyebrow"
        >
          {SITE_CONFIG.brand.productName}
        </motion.span>

        {/* Line-by-line headline reveal */}
        <h1 className="mx-auto max-w-4xl text-[clamp(2.6rem,8.4vw,5.6rem)] font-bold leading-[1.03] tracking-[-0.045em] text-[#f5f5f7]">
          {HEADLINE_LINES.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-1">
              <motion.span
                className="block"
                initial={{ y: "105%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{
                  duration: 0.78,
                  delay: 0.1 + i * 0.14,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.7,
            delay: 0.42,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-xl"
        >
          {SITE_CONFIG.brand.description}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.7,
            delay: 0.56,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <Link href="/order" className="btn-primary">
            Order Now
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="#pricing" className="btn-secondary">
            See Pricing
          </Link>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.7 }}
          className="mt-4 text-xs text-zinc-500 sm:text-sm"
        >
          Starting at {formatINR(SITE_CONFIG.pricing["22"].price)} (
          {SITE_CONFIG.policies.shipping.toLowerCase()}) &middot;{" "}
          {SITE_CONFIG.policies.compatibility}
        </motion.p>

        {/* Monitor fades in, then backlight ring "switches on" */}
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.95,
            delay: 0.32,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="relative mx-auto mt-12 max-w-[1040px] sm:mt-16"
        >
          {/* Backlight switch-on halo directly behind monitor frame */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{
              opacity: [0, 0.9, 0.75, 0.95],
              filter: [
                "hue-rotate(0deg) blur(44px)",
                "hue-rotate(0deg) blur(52px)",
                "hue-rotate(18deg) blur(56px)",
                "hue-rotate(0deg) blur(52px)",
              ],
            }}
            transition={{
              opacity: { duration: 1.4, delay: 0.85, ease: "easeOut" },
              filter: {
                duration: 12,
                delay: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
              },
            }}
            className="pointer-events-none absolute -inset-3 rounded-[36px] sm:-inset-5"
            style={{
              background:
                "linear-gradient(120deg, rgba(168,85,247,0.65), rgba(56,189,248,0.6), rgba(245,158,11,0.52))",
            }}
          />

          <figure className="relative overflow-hidden rounded-[22px] border border-white/15 bg-black shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:rounded-[30px]">
            <img
              src="/images/hero-galaxy.jpeg"
              alt="Ultrawide monitor illuminated by AmbiLights matching purple, blue and warm nebula colours on the wall behind it"
              className="aspect-[16/10] w-full object-cover"
              loading="eager"
              fetchPriority="high"
            />
          </figure>
        </motion.div>
      </div>
    </section>
  );
}
