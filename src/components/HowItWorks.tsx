"use client";

import { motion } from "framer-motion";
import { Monitor, Sparkles, Sun } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Screen colours",
    description:
      "AmbiLights reads the colours playing along the edges of your Windows desktop monitor.",
    icon: Monitor,
  },
  {
    num: "02",
    title: "Sync",
    description:
      "Those colours are matched with the LED backlighting behind your monitor.",
    icon: Sparkles,
  },
  {
    num: "03",
    title: "Matching light on the wall",
    description:
      "Your wall glows with the scene on screen, making your setup feel wider and more immersive.",
    icon: Sun,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="relative border-y border-white/10 bg-[#0b0b10] py-20 sm:py-28"
    >
      <div className="container-xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 text-center sm:mb-16"
        >
          <span className="eyebrow">How It Works</span>
          <h2 className="section-title">From pixels to the wall.</h2>
          <p className="section-lead">
            A seamless extension of your display in three simple steps.
          </p>
        </motion.div>

        <div className="grid gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <motion.article
                key={step.num}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.65,
                  delay: i * 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group glass-card p-7 transition-colors duration-300 hover:border-white/25 hover:bg-[#14141d]"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-400/25 bg-sky-400/10 text-sky-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold tracking-widest text-zinc-500">
                    {step.num}
                  </span>
                </div>
                <h3 className="mb-2 text-xl font-semibold tracking-tight text-white">
                  {step.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {step.description}
                </p>
              </motion.article>
            );
          })}
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <motion.figure
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-[24px] border border-white/10 bg-black"
          >
            <img
              src="/images/promo-sync.jpeg"
              alt="AmbiLights screen sync visual showing pink and cyan futuristic city colours glowing behind the monitor"
              className="aspect-square w-full object-cover"
              loading="lazy"
            />
          </motion.figure>

          <motion.figure
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-[24px] border border-white/10 bg-black"
          >
            <img
              src="/images/compare-ambient-rgb.jpeg"
              alt="Side-by-side comparison of ambient backlighting matching on-screen colours versus standard static RGB backlighting"
              className="aspect-square w-full object-cover"
              loading="lazy"
            />
          </motion.figure>
        </div>
      </div>
    </section>
  );
}
