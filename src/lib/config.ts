/**
 * AmbiLights — Single Source of Truth Configuration
 * Edit prices, phone numbers, WhatsApp number, policies, gallery images,
 * and future payment gateway settings here.
 */

export type MonitorSizeKey = "22" | "24" | "27";

export interface MonitorOption {
  size: MonitorSizeKey;
  label: string;
  price: number;
  note: string;
  image: string;
  scale: number; // Relative visual monitor scale for smooth preview transitions
  glow: string; // Matching ambient backlight gradient
}

export interface GalleryItem {
  src: string;
  alt: string;
  caption: string;
  square?: boolean;
}

export interface SceneItem {
  id: "gaming" | "movies" | "work";
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  glowPrimary: string;
  glowSecondary: string;
  accentHex: string;
}

export const SITE_CONFIG = {
  brand: {
    name: "AmbiLights",
    productName: "AmbiLights Ambient Monitor Light",
    tagline: "Your screen, beyond its edges.",
    description:
      "LED backlighting that syncs with what's on your screen, for immersive gaming, movies and work.",
    location: "Pune / PCMC",
  },

  contact: {
    whatsappNumber: "917378447774",
    whatsappDisplay: "+91 7378447774",
    phones: [
      { display: "7378447774", href: "tel:+917378447774" },
      { display: "8380995253", href: "tel:+918380995253" },
    ],
  },

  currency: "₹",

  pricing: {
    "22": {
      size: "22",
      label: "22-inch",
      price: 1700,
      note: "Shipping included",
      image: "/images/size-22-desk.jpg",
      scale: 0.88,
      glow: "radial-gradient(circle at 25% 50%, rgba(99,102,241,0.42), transparent 55%), radial-gradient(circle at 75% 45%, rgba(251,146,60,0.42), transparent 55%)",
    },
    "24": {
      size: "24",
      label: "24-inch",
      price: 1800,
      note: "Shipping included",
      image: "/images/size-24-desk.jpg",
      scale: 0.94,
      glow: "radial-gradient(circle at 20% 50%, rgba(45,212,191,0.46), transparent 55%), radial-gradient(circle at 80% 45%, rgba(244,63,94,0.42), transparent 55%)",
    },
    "27": {
      size: "27",
      label: "27-inch",
      price: 2200,
      note: "Shipping included",
      image: "/images/size-27-desk.jpg",
      scale: 1,
      glow: "radial-gradient(circle at 22% 50%, rgba(99,102,241,0.46), transparent 55%), radial-gradient(circle at 80% 55%, rgba(251,146,60,0.42), transparent 55%)",
    },
  } satisfies Record<MonitorSizeKey, MonitorOption>,

  policies: {
    compatibility: "Works with Windows desktop PCs only.",
    warranty: "6-month warranty",
    physicalDamage: "Physical damage not covered",
    support: "24/7 support",
    delivery: "Delivery in 3–6 days",
    shipping: "Shipping included",
  },

  /**
   * Payment configuration & future gateway hook.
   * Currently set to "upi_qr" (UPI QR + screenshot upload + UTR via Supabase).
   * To integrate a payment gateway later, switch mode to "gateway" and add
   * the checkout handler inside OrderFlow.tsx -> submitOrder().
   */
  payment: {
    mode: "upi_qr" as "upi_qr" | "gateway",
    qrImage: "/images/upi-qr.png",
    qrDownloadName: "AmbiLights-UPI-QR.png",
    maxScreenshotBytes: 5 * 1024 * 1024, // 5 MB
    allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
    notice: "Order received. Payment verification pending.",
  },

  scenes: [
    {
      id: "gaming",
      eyebrow: "Gaming",
      title: "Every scene spills into the room.",
      description:
        "Neon streets, bright explosions, and shifting skies extend beyond your bezel so every match feels wider and more immersive.",
      image: "/images/feature-gaming.jpeg",
      alt: "Racing game running on a Windows desktop monitor with cyan and warm orange-red AmbiLights glow",
      glowPrimary: "rgba(56, 189, 248, 0.55)",
      glowSecondary: "rgba(249, 115, 22, 0.52)",
      accentHex: "#38bdf8",
    },
    {
      id: "movies",
      eyebrow: "Movies",
      title: "Turn your desk into a cinema wall.",
      description:
        "Your backlight follows the mood of every frame, wrapping the wall behind your monitor in soft matching colour.",
      image: "/images/feature-movies.jpeg",
      alt: "Dark room desk setup with a dramatic night scene mirrored in cyan and orange ambient light",
      glowPrimary: "rgba(168, 85, 247, 0.52)",
      glowSecondary: "rgba(56, 189, 248, 0.45)",
      accentHex: "#a855f7",
    },
    {
      id: "work",
      eyebrow: "Work",
      title: "Warm focus, calm atmosphere.",
      description:
        "Pair clean wallpapers and daily workflows with gentle ambient light that feels easy on the eyes during long desk hours.",
      image: "/images/feature-work.jpeg",
      alt: "Clean wooden desk with a sunset mountain lake wallpaper and warm amber and soft violet wall lighting",
      glowPrimary: "rgba(245, 158, 11, 0.48)",
      glowSecondary: "rgba(167, 139, 250, 0.34)",
      accentHex: "#f59e0b",
    },
  ] satisfies SceneItem[],

  featureCards: [
    {
      id: "gaming",
      eyebrow: "Gaming",
      title: "Every scene spills into the room.",
      description:
        "Neon streets, bright explosions, and shifting skies extend beyond your bezel so every match feels wider and more immersive.",
      image: "/images/feat-gaming-alt.jpg",
      alt: "Dark-room walnut desk gaming setup with a futuristic cyberpunk street scene glowing cyan and magenta on the wall",
      glowPrimary: "rgba(56, 189, 248, 0.55)",
      accentHex: "#38bdf8",
    },
    {
      id: "movies",
      eyebrow: "Movies",
      title: "Turn your desk into a cinema wall.",
      description:
        "Your backlight follows the mood of every frame, wrapping the wall behind your monitor in soft matching colour.",
      image: "/images/feat-movies-alt.jpg",
      alt: "Dark-room desk displaying a deep blue nebula and golden spacecraft with matching blue and amber wall lighting",
      glowPrimary: "rgba(168, 85, 247, 0.52)",
      accentHex: "#a855f7",
    },
    {
      id: "work",
      eyebrow: "Work",
      title: "Warm focus, calm atmosphere.",
      description:
        "Pair clean wallpapers and daily workflows with gentle ambient light that feels easy on the eyes during long desk hours.",
      image: "/images/feat-work-alt.jpg",
      alt: "Minimal walnut desk workspace with emerald teal mountain dusk wallpaper and gentle teal and amber wall lighting",
      glowPrimary: "rgba(245, 158, 11, 0.48)",
      accentHex: "#f59e0b",
    },
  ],

  demoScenes: [
    {
      id: "cyber",
      label: "Cyber Neon",
      image: "/images/gallery-cyberpunk.jpeg",
      alt: "Cyberpunk neon city wallpaper with magenta and cyan backlight",
      leftGlow: "rgba(232, 121, 249, 0.62)",
      rightGlow: "rgba(34, 211, 238, 0.62)",
    },
    {
      id: "upgrade",
      label: "Street Glow",
      image: "/images/promo-upgrade.jpeg",
      alt: "Neon racing car scene synced with cyan and orange backlight",
      leftGlow: "rgba(56, 189, 248, 0.6)",
      rightGlow: "rgba(249, 115, 22, 0.58)",
    },
    {
      id: "racing",
      label: "Night Drive",
      image: "/images/gallery-driving.jpeg",
      alt: "Open-world driving game with purple and blue wall glow",
      leftGlow: "rgba(168, 85, 247, 0.58)",
      rightGlow: "rgba(56, 189, 248, 0.58)",
    },
    {
      id: "aurora",
      label: "Aurora Forest",
      image: "/images/demo-emerald.jpg",
      alt: "Misty emerald aurora forest night scene with green and ice-blue wall glow",
      leftGlow: "rgba(52, 211, 153, 0.56)",
      rightGlow: "rgba(56, 189, 248, 0.52)",
    },
  ],

  gallery: [
    {
      src: "/images/gallery-cyberpunk.jpeg",
      alt: "Cyberpunk city wallpaper glowing magenta on the left and cyan on the right behind the monitor",
      caption: "Cyberpunk neon glow",
    },
    {
      src: "/images/gallery-driving.jpeg",
      alt: "Driving game scene with AmbiLights matching purple left and cool blue right tones on the wall",
      caption: "Open-world gaming",
    },
    {
      src: "/images/hero-galaxy.jpeg",
      alt: "Ultrawide curved monitor showing a nebula with matching purple, blue and gold wall backlighting",
      caption: "Cosmic ultrawide setup",
    },
    {
      src: "/images/feature-gaming.jpeg",
      alt: "Racing game with cyan and orange-red AmbiLights wall glow",
      caption: "Racing action synced",
    },
    {
      src: "/images/feature-movies.jpeg",
      alt: "Dark room desk with hypercar wallpaper mirrored in cyan and orange ambient light",
      caption: "Night-drive atmosphere",
    },
    {
      src: "/images/feature-work.jpeg",
      alt: "Wooden desk setup with mountain sunset wallpaper and warm ambient glow",
      caption: "Calm workday glow",
    },
    {
      src: "/images/promo-upgrade.jpeg",
      alt: "AmbiLights showcase graphic featuring neon car scene synced with cyan and orange backlight",
      caption: "Upgrade your glow",
      square: true,
    },
    {
      src: "/images/promo-sync.jpeg",
      alt: "AmbiLights showcase graphic highlighting screen sync behind a curved monitor",
      caption: "Immersive screen sync",
      square: true,
    },
    {
      src: "/images/compare-ambient-rgb.jpeg",
      alt: "Comparison graphic between screen-matched ambient backlight and static RGB backlight",
      caption: "Ambient vs. RGB",
      square: true,
    },
  ] satisfies GalleryItem[],

  faqs: [
    {
      q: "What systems is AmbiLights compatible with?",
      a: "AmbiLights works with Windows desktop PCs only.",
    },
    {
      q: "What monitor sizes are available and how much do they cost?",
      a: "We offer three sizes with shipping included: 22-inch at ₹1,700, 24-inch at ₹1,800, and 27-inch at ₹2,200.",
    },
    {
      q: "How long does delivery take?",
      a: "Delivery takes 3–6 days. We are based in Pune / PCMC, and shipping is included in every listed price.",
    },
    {
      q: "What does the warranty cover?",
      a: "AmbiLights includes a 6-month warranty and 24/7 support. Physical damage is not covered under warranty.",
    },
    {
      q: "How do I place an order?",
      a: "Open the Order Now page, pick your monitor size, enter your delivery details, confirm you are using a Windows desktop PC, and review your order. Scan the UPI QR code to pay the total amount, upload your payment successful screenshot with the UPI transaction ID (UTR), and submit. You will receive an order ID and can message us on WhatsApp at +91 7378447774.",
    },
  ],
};

export function formatINR(amount: number): string {
  return `${SITE_CONFIG.currency}${amount.toLocaleString("en-IN")}`;
}

export function buildReviewWhatsAppUrl(): string {
  const msg = encodeURIComponent(
    "Hi AmbiLights, I ordered from you and would like to share my experience:"
  );
  return `https://wa.me/${SITE_CONFIG.contact.whatsappNumber}?text=${msg}`;
}
