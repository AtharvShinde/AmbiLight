"use client";

import { motion } from "framer-motion";
import { ShieldCheck, Truck } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";

export function WarrantyShipping() {
  return (
    <section
      id="warranty-shipping"
      className="border-y border-white/10 bg-[#0b0b10] py-20 sm:py-28"
    >
      <div className="container-xl">
        <div className="grid gap-5 md:grid-cols-2">
          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="glass-card p-8 sm:p-10"
          >
            <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-sky-400">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Warranty &amp; Support
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
              Clear coverage and direct help whenever you need it.
            </p>
            <ul className="mt-6 flex flex-col gap-2.5 text-sm text-zinc-200">
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                {SITE_CONFIG.policies.warranty}
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                {SITE_CONFIG.policies.physicalDamage}
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                {SITE_CONFIG.policies.support}
              </li>
            </ul>
          </motion.article>

          <motion.article
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="glass-card p-8 sm:p-10"
          >
            <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-sky-400">
              <Truck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Shipping
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
              Shipping is included on every monitor size — no hidden delivery charges.
            </p>
            <ul className="mt-6 flex flex-col gap-2.5 text-sm text-zinc-200">
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                {SITE_CONFIG.policies.delivery}
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                Based in {SITE_CONFIG.brand.location}
              </li>
              <li className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                {SITE_CONFIG.policies.shipping}
              </li>
            </ul>
          </motion.article>
        </div>
      </div>
    </section>
  );
}
