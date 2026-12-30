"use client";

import { motion } from "framer-motion";
import { MessageCircle, Star } from "lucide-react";
import { buildReviewWhatsAppUrl } from "@/lib/config";

interface SampleReview {
  name: string;
  city: string;
  size: string;
  rating: number;
  quote: string;
}

const SAMPLE_REVIEWS: SampleReview[] = [
  {
    name: "Rohan Deshmukh",
    city: "Pune, Maharashtra",
    size: "24-inch",
    rating: 5,
    quote:
      "Late-night racing games feel completely different now. The colours on the wall match the screen cleanly and it was easy to set up on my Windows PC.",
  },
  {
    name: "Ananya Iyer",
    city: "Bengaluru, Karnataka",
    size: "27-inch",
    rating: 5,
    quote:
      "Looks super clean even while working with a calm wallpaper. Shipping included made pricing straightforward, and the build feels neat behind the monitor.",
  },
  {
    name: "Kabir Malhotra",
    city: "New Delhi",
    size: "24-inch",
    rating: 5,
    quote:
      "Movies on a dark desk look way more immersive now. Ordered via WhatsApp and got clear updates until delivery.",
  },
  {
    name: "Sneha Nair",
    city: "Kochi, Kerala",
    size: "22-inch",
    rating: 4,
    quote:
      "Great ambient upgrade for the price. Just make sure you are on a Windows desktop PC before ordering since it is made only for Windows desktops.",
  },
  {
    name: "Arjun Reddy",
    city: "Hyderabad, Telangana",
    size: "27-inch",
    rating: 5,
    quote:
      "The shift from bright explosions to cool night scenes behind my screen is honestly awesome. Worth it for my gaming desk.",
  },
  {
    name: "Priya Chatterjee",
    city: "Kolkata, West Bengal",
    size: "24-inch",
    rating: 5,
    quote:
      "Warm sunset wallpapers look so relaxing after work. Packaging was safe and delivery arrived right within the 3–6 day window.",
  },
];

export function Reviews() {
  return (
    <section id="reviews" className="py-20 sm:py-28">
      <div className="container-xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mb-12 text-center sm:mb-14"
        >
          <span className="mb-3 inline-flex items-center rounded-full border border-amber-400/35 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
            Sample Preview — Placeholder Reviews
          </span>
          <h2 className="section-title">Loved on desks across India.</h2>
          <p className="section-lead">
            Sample placeholder reviews for layout preview only. Replace these
            with real customer feedback as orders come in.
          </p>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLE_REVIEWS.map((review, index) => (
            <motion.article
              key={`${review.name}-${review.city}`}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: (index % 3) * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="glass-card flex flex-col justify-between gap-5 p-6 transition-colors duration-300 hover:border-white/25"
            >
              <div>
                <div
                  className="mb-4 flex items-center gap-1"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-600"
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-zinc-200 sm:text-[15px]">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>

              <div className="border-t border-white/10 pt-4">
                <p className="text-sm font-semibold text-white">
                  {review.name}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {review.city} &middot; {review.size} &middot; Sample
                </p>
              </div>
            </motion.article>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="glass-card mx-auto mt-10 max-w-2xl px-6 py-8 text-center sm:px-10"
        >
          <p className="text-base text-zinc-300">
            Ordered from us? Share your experience and we’ll feature it here.
          </p>
          <div className="mt-5">
            <a
              href={buildReviewWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Share on WhatsApp
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
