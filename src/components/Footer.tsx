import Link from "next/link";
import { Phone } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="border-t border-white/10 bg-[#08080c] pb-10 pt-16"
    >
      <div className="container-xl">
        <div className="grid gap-10 border-b border-white/10 pb-12 md:grid-cols-[1.4fr_1.3fr_0.8fr]">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-white"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[7px] p-[2px]"
                style={{
                  background:
                    "conic-gradient(from 180deg, #38bdf8, #a855f7, #f59e0b, #38bdf8)",
                }}
              >
                <span className="h-full w-full rounded-[5px] bg-[#050507]" />
              </span>
              <span>{SITE_CONFIG.brand.name}</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
              {SITE_CONFIG.brand.productName}. {SITE_CONFIG.brand.description}{" "}
              Based in {SITE_CONFIG.brand.location}.
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Contact
            </h3>
            <p className="mb-4 text-base text-zinc-200">
              For more information call{" "}
              <a
                href={SITE_CONFIG.contact.phones[0].href}
                className="underline decoration-white/30 underline-offset-4 hover:text-white"
              >
                {SITE_CONFIG.contact.phones[0].display}
              </a>{" "}
              or{" "}
              <a
                href={SITE_CONFIG.contact.phones[1].href}
                className="underline decoration-white/30 underline-offset-4 hover:text-white"
              >
                {SITE_CONFIG.contact.phones[1].display}
              </a>
              .
            </p>
            <div className="flex flex-wrap gap-2.5">
              {SITE_CONFIG.contact.phones.map((phone) => (
                <a
                  key={phone.display}
                  href={phone.href}
                  className="btn-secondary !min-h-[38px] !px-4 !text-[13px]"
                >
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  Call {phone.display}
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
              Explore
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm text-zinc-400">
              <li>
                <Link href="/#features" className="hover:text-white">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-white">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/order" className="hover:text-white">
                  Order Now
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            &copy; {year} {SITE_CONFIG.brand.name}. All rights reserved.
          </span>
          <span>
            {SITE_CONFIG.policies.compatibility} &middot;{" "}
            {SITE_CONFIG.brand.location}
          </span>
        </div>
      </div>
    </footer>
  );
}
