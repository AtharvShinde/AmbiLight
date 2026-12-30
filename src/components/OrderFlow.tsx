"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  MessageCircle,
  RefreshCw,
  Upload,
} from "lucide-react";
import {
  SITE_CONFIG,
  type MonitorSizeKey,
  formatINR,
} from "@/lib/config";
import {
  PAYMENT_BUCKET,
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";

type Step = 1 | 2 | 3 | 4;

interface FormState {
  size: MonitorSizeKey;
  quantity: number;
  fullName: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
  notes: string;
  windowsConfirmed: boolean;
  utr: string;
  honeypot: string;
}

type ErrorMap = Partial<Record<keyof FormState | "screenshot" | "submit", string>>;

interface ConfirmedOrder {
  orderCode: string;
  totalAmount: number;
}

const SIZE_KEYS: MonitorSizeKey[] = ["22", "24", "27"];

const STEP_LABELS: { num: Step; label: string }[] = [
  { num: 1, label: "Size" },
  { num: 2, label: "Details" },
  { num: 3, label: "Review" },
  { num: 4, label: "Pay" },
];

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function OrderFlow() {
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedAtRef = useRef<number>(Date.now());

  const [step, setStep] = useState<Step>(1);
  const [errors, setErrors] = useState<ErrorMap>({});
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );

  const [form, setForm] = useState<FormState>({
    size: "24",
    quantity: 1,
    fullName: "",
    mobile: "",
    email: "",
    address: "",
    city: "",
    pincode: "",
    notes: "",
    windowsConfirmed: false,
    utr: "",
    honeypot: "",
  });

  // Pre-select size from ?size=22|24|27
  useEffect(() => {
    const param = searchParams.get("size");
    if (param === "22" || param === "24" || param === "27") {
      setForm((prev) => ({ ...prev, size: param }));
    }
  }, [searchParams]);

  // Clean up preview object URL on change/unmount
  useEffect(() => {
    return () => {
      if (screenshotPreview) URL.revokeObjectURL(screenshotPreview);
    };
  }, [screenshotPreview]);

  const selectedOption = SITE_CONFIG.pricing[form.size];
  const displayTotal = selectedOption.price * form.quantity;

  const updateField = <K extends keyof FormState>(
    key: K,
    value: FormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = SITE_CONFIG.payment.allowedMimeTypes as readonly string[];
    if (!allowed.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        screenshot: "Please upload a JPG, PNG, or WEBP image.",
      }));
      event.target.value = "";
      return;
    }

    if (file.size > SITE_CONFIG.payment.maxScreenshotBytes) {
      setErrors((prev) => ({
        ...prev,
        screenshot: "File must be 5 MB or smaller.",
      }));
      event.target.value = "";
      return;
    }

    if (screenshotPreview) URL.revokeObjectURL(screenshotPreview);
    setScreenshotFile(file);
    setScreenshotPreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, screenshot: undefined, submit: undefined }));
  };

  const triggerReplaceFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const validateDetails = (): boolean => {
    const next: ErrorMap = {};

    if (form.fullName.trim().length < 2) {
      next.fullName = "Please enter your full name.";
    }
    if (!/^\d{10}$/.test(form.mobile.trim())) {
      next.mobile = "Please enter a valid 10-digit mobile number.";
    }
    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      next.email = "Please enter a valid email address.";
    }
    if (form.address.trim().length < 5) {
      next.address = "Please enter your full delivery address.";
    }
    if (form.city.trim().length < 2) {
      next.city = "Please enter your city.";
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = "Please enter a valid 6-digit PIN code.";
    }
    if (!form.windowsConfirmed) {
      next.windowsConfirmed = "Please confirm you're using a Windows desktop PC.";
    }

    setErrors((prev) => ({ ...prev, ...next }));
    return Object.keys(next).length === 0;
  };

  const cleanUtr = form.utr.trim();
  const isUtrValid = cleanUtr.length >= 6 && cleanUtr.length <= 30;
  const canSubmitPayment = Boolean(screenshotFile) && isUtrValid && !isSubmitting;

  const buildOrderWhatsAppUrl = (orderCode: string, totalAmount: number) => {
    const lines = [
      `Hi AmbiLights, I placed an order and uploaded my payment screenshot.`,
      "",
      `Order ID: ${orderCode}`,
      `Name: ${form.fullName.trim()}`,
      `Monitor Size: ${selectedOption.label} x ${form.quantity}`,
      `Amount Paid: ${formatINR(totalAmount)}`,
      `UTR: ${cleanUtr.toUpperCase()}`,
    ];
    return `https://wa.me/${SITE_CONFIG.contact.whatsappNumber}?text=${encodeURIComponent(
      lines.join("\n")
    )}`;
  };

  /**
   * Future payment gateway hook:
   * Add a branch for SITE_CONFIG.payment.mode === "gateway" to integrate
   * Razorpay/Stripe later without changing steps 1–3.
   */
  const submitOrder = async () => {
    if (!validateDetails()) {
      setStep(2);
      return;
    }

    const nextErrors: ErrorMap = {};
    if (!screenshotFile) {
      nextErrors.screenshot =
        "Please upload your payment successful screenshot.";
    }
    if (!isUtrValid) {
      nextErrors.utr = "Please enter a valid UPI transaction ID (UTR).";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      return;
    }

    // Basic spam checks (honeypot + minimum fill time)
    if (form.honeypot.trim() !== "") {
      setErrors((prev) => ({ ...prev, submit: "Submission rejected." }));
      return;
    }
    if (Date.now() - mountedAtRef.current < 2000) {
      setErrors((prev) => ({
        ...prev,
        submit: "Please take a moment to review your details and try again.",
      }));
      return;
    }

    if (!isSupabaseConfigured) {
      setErrors((prev) => ({
        ...prev,
        submit:
          "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      }));
      return;
    }

    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, submit: undefined }));

    try {
      const supabase = getSupabaseClient();
      const file = screenshotFile!;
      const ext = MIME_TO_EXT[file.type] ?? "jpg";
      const fileName = `${crypto.randomUUID()}.${ext}`;
      const screenshotPath = `orders/${fileName}`;

      // 1. Upload screenshot to private Supabase Storage bucket
      const { error: uploadError } = await supabase.storage
        .from(PAYMENT_BUCKET)
        .upload(screenshotPath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          uploadError.message || "Failed to upload payment screenshot."
        );
      }

      // 2. Create order via server-side RPC (price is strictly computed on the server)
      const { data, error: rpcError } = await supabase.rpc("create_order", {
        p_full_name: form.fullName.trim(),
        p_mobile: form.mobile.trim(),
        p_email: form.email.trim(),
        p_address: form.address.trim(),
        p_city: form.city.trim(),
        p_pincode: form.pincode.trim(),
        p_monitor_size: form.size,
        p_quantity: form.quantity,
        p_utr: cleanUtr,
        p_screenshot_path: screenshotPath,
        p_notes: form.notes.trim(),
        p_honeypot: form.honeypot,
      });

      if (rpcError || !data) {
        throw new Error(rpcError?.message || "Could not save your order.");
      }

      const result = data as { order_code: string; total_amount: number };
      setConfirmedOrder({
        orderCode: result.order_code,
        totalAmount: result.total_amount,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while placing your order.";
      setErrors((prev) => ({ ...prev, submit: message }));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirmation screen after successful Supabase order creation
  if (confirmedOrder) {
    const waUrl = buildOrderWhatsAppUrl(
      confirmedOrder.orderCode,
      confirmedOrder.totalAmount
    );

    return (
      <div className="container-xl pb-24 pt-28 sm:pt-36">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="glass-card mx-auto max-w-xl p-8 text-center sm:p-12"
        >
          <span className="mx-auto mb-5 inline-flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-400/15 text-emerald-300">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </span>

          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Order received. Payment verification pending.
          </h1>
          <p className="mt-3 text-sm text-zinc-400 sm:text-base">
            We’ve saved your order and payment screenshot securely. Our team
            will verify your payment and update you shortly.
          </p>

          <div className="mx-auto mt-7 rounded-2xl border border-white/15 bg-black/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Your Order ID
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-sky-400">
              {confirmedOrder.orderCode}
            </p>
            <p className="mt-2 text-sm text-zinc-300">
              Total:{" "}
              <strong className="text-white">
                {formatINR(confirmedOrder.totalAmount)}
              </strong>{" "}
              &middot; {selectedOption.label} &times; {form.quantity}
            </p>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp w-full sm:w-auto"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Message us on WhatsApp
            </a>
          </div>
          <p className="mt-4 text-xs text-zinc-500">
            WhatsApp: {SITE_CONFIG.contact.whatsappDisplay}
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="container-xl pb-24 pt-28 sm:pt-32">
      <div className="mb-10 text-center">
        <span className="eyebrow">Book / Order</span>
        <h1 className="section-title">Order your AmbiLights.</h1>
        <p className="section-lead">
          Shipping is included, and delivery takes 3–6 days. Based in{" "}
          {SITE_CONFIG.brand.location}.
        </p>
      </div>

      {/* Compatibility reminder */}
      <div
        role="note"
        className="mx-auto mb-8 flex max-w-5xl items-start gap-3.5 rounded-[20px] border border-amber-400/35 bg-amber-400/[0.08] p-4 sm:p-5"
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-amber-300">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-amber-200">
            {SITE_CONFIG.policies.compatibility}
          </p>
          <p className="text-xs text-zinc-300 sm:text-sm">
            Please confirm your setup is a Windows desktop PC before submitting.
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="mx-auto mb-10 flex max-w-xl items-center justify-between gap-2">
        {STEP_LABELS.map((item, idx) => {
          const isActive = step === item.num;
          const isDone = step > item.num;
          return (
            <div key={item.num} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (item.num === 1) setStep(1);
                  else if (item.num === 2) setStep(2);
                  else if (item.num === 3 && validateDetails()) setStep(3);
                  else if (item.num === 4 && validateDetails()) setStep(4);
                }}
                className="flex items-center gap-2 text-xs font-medium focus-visible:outline-none sm:text-sm"
              >
                <span
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    isDone
                      ? "bg-sky-400 text-black"
                      : isActive
                        ? "bg-white text-black"
                        : "border border-white/20 bg-white/[0.04] text-zinc-400"
                  }`}
                >
                  {isDone ? <Check className="h-4 w-4" /> : item.num}
                </span>
                <span
                  className={`hidden sm:inline ${
                    isActive || isDone ? "text-white" : "text-zinc-500"
                  }`}
                >
                  {item.label}
                </span>
              </button>
              {idx < STEP_LABELS.length - 1 && (
                <span
                  className={`h-px flex-1 transition-colors ${
                    step > item.num ? "bg-sky-400" : "bg-white/15"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="mx-auto grid max-w-5xl items-start gap-7 lg:grid-cols-[1.3fr_0.85fr]">
        {/* Main Step Card */}
        <div className="glass-card p-6 sm:p-8">
          {/* Hidden honeypot input for basic spam protection */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={form.honeypot}
              onChange={(e) => updateField("honeypot", e.target.value)}
            />
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="mb-1 text-2xl font-bold tracking-tight text-white">
                  Select your monitor size
                </h2>
                <p className="mb-6 text-sm text-zinc-400">
                  Shipping is included in every size.
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  {SIZE_KEYS.map((key) => {
                    const option = SITE_CONFIG.pricing[key];
                    const checked = form.size === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateField("size", key)}
                        className={`rounded-2xl border p-5 text-left transition-all ${
                          checked
                            ? "border-sky-400 bg-sky-400/[0.1] shadow-[0_0_24px_rgba(56,189,248,0.14)]"
                            : "border-white/15 bg-black/40 hover:border-white/30"
                        }`}
                      >
                        <p className="text-lg font-bold text-white">
                          {option.label}
                        </p>
                        <p className="mt-1 text-2xl font-bold tracking-tight text-white">
                          {formatINR(option.price)}
                        </p>
                        <p className="mt-1 text-xs text-sky-400">
                          {option.note}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6">
                  <label
                    htmlFor="quantity"
                    className="mb-2 block text-sm font-medium text-white"
                  >
                    Quantity
                  </label>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 p-1">
                    <button
                      type="button"
                      onClick={() =>
                        updateField("quantity", Math.max(1, form.quantity - 1))
                      }
                      aria-label="Decrease quantity"
                      className="h-9 w-9 rounded-full bg-white/10 text-lg font-semibold text-white hover:bg-white/20"
                    >
                      -
                    </button>
                    <input
                      id="quantity"
                      type="number"
                      min={1}
                      max={50}
                      value={form.quantity}
                      onChange={(e) => {
                        const n = parseInt(e.target.value, 10);
                        updateField(
                          "quantity",
                          Number.isNaN(n) ? 1 : Math.min(50, Math.max(1, n))
                        );
                      }}
                      className="w-14 bg-transparent text-center text-base font-semibold text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateField("quantity", Math.min(50, form.quantity + 1))
                      }
                      aria-label="Increase quantity"
                      className="h-9 w-9 rounded-full bg-white/10 text-lg font-semibold text-white hover:bg-white/20"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="btn-primary"
                  >
                    Continue to Details
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="mb-1 text-2xl font-bold tracking-tight text-white">
                  Delivery details
                </h2>
                <p className="mb-6 text-sm text-zinc-400">
                  Enter where we should ship your AmbiLights.
                </p>

                <div className="grid gap-4">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="mb-1.5 block text-sm font-medium text-white"
                    >
                      Full name
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      value={form.fullName}
                      onChange={(e) => updateField("fullName", e.target.value)}
                      placeholder="Your full name"
                      className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-rose-400">
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="mobile"
                        className="mb-1.5 block text-sm font-medium text-white"
                      >
                        Mobile number (10 digits)
                      </label>
                      <input
                        id="mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={form.mobile}
                        onChange={(e) =>
                          updateField(
                            "mobile",
                            e.target.value.replace(/\D/g, "").slice(0, 10)
                          )
                        }
                        placeholder="10-digit number"
                        className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                      />
                      {errors.mobile && (
                        <p className="mt-1 text-xs text-rose-400">
                          {errors.mobile}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-sm font-medium text-white"
                      >
                        Email{" "}
                        <span className="font-normal text-zinc-500">
                          (optional)
                        </span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField("email", e.target.value)}
                        placeholder="you@example.com"
                        className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-rose-400">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="address"
                      className="mb-1.5 block text-sm font-medium text-white"
                    >
                      Full delivery address
                    </label>
                    <textarea
                      id="address"
                      rows={3}
                      value={form.address}
                      onChange={(e) => updateField("address", e.target.value)}
                      placeholder="House / flat no., building, street, landmark"
                      className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                    />
                    {errors.address && (
                      <p className="mt-1 text-xs text-rose-400">
                        {errors.address}
                      </p>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="city"
                        className="mb-1.5 block text-sm font-medium text-white"
                      >
                        City
                      </label>
                      <input
                        id="city"
                        type="text"
                        value={form.city}
                        onChange={(e) => updateField("city", e.target.value)}
                        placeholder="Pune / PCMC or your city"
                        className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-rose-400">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pincode"
                        className="mb-1.5 block text-sm font-medium text-white"
                      >
                        PIN code (6 digits)
                      </label>
                      <input
                        id="pincode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={form.pincode}
                        onChange={(e) =>
                          updateField(
                            "pincode",
                            e.target.value.replace(/\D/g, "").slice(0, 6)
                          )
                        }
                        placeholder="6-digit PIN code"
                        className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                      />
                      {errors.pincode && (
                        <p className="mt-1 text-xs text-rose-400">
                          {errors.pincode}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="notes"
                      className="mb-1.5 block text-sm font-medium text-white"
                    >
                      Notes{" "}
                      <span className="font-normal text-zinc-500">
                        (optional)
                      </span>
                    </label>
                    <textarea
                      id="notes"
                      rows={2}
                      value={form.notes}
                      onChange={(e) => updateField("notes", e.target.value)}
                      placeholder="Any delivery instructions or questions"
                      className="w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-400/35 bg-amber-400/[0.08] p-4">
                      <input
                        type="checkbox"
                        checked={form.windowsConfirmed}
                        onChange={(e) =>
                          updateField("windowsConfirmed", e.target.checked)
                        }
                        className="mt-0.5 h-5 w-5 shrink-0 accent-amber-400"
                      />
                      <span className="text-sm leading-snug text-white">
                        I confirm I&apos;m using a Windows desktop PC.
                      </span>
                    </label>
                    {errors.windowsConfirmed && (
                      <p className="mt-1.5 text-xs text-rose-400">
                        {errors.windowsConfirmed}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="btn-secondary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (validateDetails()) setStep(3);
                    }}
                    className="btn-primary"
                  >
                    Review Order
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
              >
                <h2 className="mb-1 text-2xl font-bold tracking-tight text-white">
                  Review your order
                </h2>
                <p className="mb-6 text-sm text-zinc-400">
                  Confirm everything looks right before proceeding to UPI payment.
                </p>

                <dl className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/40 text-sm">
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-zinc-400">Name</dt>
                    <dd className="text-right font-medium text-white">
                      {form.fullName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-zinc-400">Mobile</dt>
                    <dd className="text-right font-medium text-white">
                      {form.mobile}
                    </dd>
                  </div>
                  {form.email && (
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-zinc-400">Email</dt>
                      <dd className="text-right font-medium text-white">
                        {form.email}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-zinc-400">Address</dt>
                    <dd className="max-w-[260px] text-right font-medium text-white">
                      {form.address}, {form.city} – {form.pincode}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-zinc-400">Monitor</dt>
                    <dd className="text-right font-medium text-white">
                      {selectedOption.label} &times; {form.quantity}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-zinc-400">Total amount</dt>
                    <dd className="text-right text-base font-bold text-sky-400">
                      {formatINR(displayTotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-zinc-400">Compatibility</dt>
                    <dd className="text-right font-medium text-amber-300">
                      Windows desktop PC confirmed
                    </dd>
                  </div>
                  {form.notes && (
                    <div className="flex justify-between gap-4 px-4 py-3">
                      <dt className="text-zinc-400">Notes</dt>
                      <dd className="max-w-[260px] text-right font-medium text-white">
                        {form.notes}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="btn-secondary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Edit Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="btn-primary"
                  >
                    Proceed to Payment
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.25 }}
              >
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight text-white">
                      Pay via UPI
                    </h2>
                    <p className="mt-0.5 text-sm text-zinc-400">
                      Scan the QR code below using any UPI app.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-sky-400/35 bg-sky-400/[0.1] px-4 py-2 text-right">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                      Amount to Pay
                    </p>
                    <p className="text-2xl font-bold tracking-tight text-white">
                      {formatINR(displayTotal)}
                    </p>
                  </div>
                </div>

                {!isSupabaseConfigured && (
                  <div
                    role="alert"
                    className="mb-6 rounded-xl border border-amber-400/40 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-200 sm:text-sm"
                  >
                    <strong>Setup required:</strong> Supabase environment variables
                    are not configured yet. Add{" "}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                    <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                    to <code className="font-mono">.env.local</code>, run{" "}
                    <code className="font-mono">supabase/schema.sql</code>, and
                    rebuild to accept live orders.
                  </div>
                )}

                {/* Exact attached UPI QR image — rendered untouched */}
                <div className="flex flex-col items-center rounded-2xl border border-white/15 bg-black/40 p-5 sm:p-6">
                  <div className="overflow-hidden rounded-2xl bg-white p-2 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
                    <img
                      src={SITE_CONFIG.payment.qrImage}
                      alt="AmbiLights UPI QR code for payment"
                      className="h-auto w-[240px] sm:w-[270px]"
                    />
                  </div>

                  <a
                    href={SITE_CONFIG.payment.qrImage}
                    download={SITE_CONFIG.payment.qrDownloadName}
                    className="btn-secondary mt-4 !min-h-[40px] !px-5 !text-sm"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Save QR Code
                  </a>
                </div>

                {/* Screenshot Upload Prompt */}
                <div className="mt-7">
                  <label className="mb-2 block text-sm font-semibold text-white">
                    Upload payment successful screenshot here to confirm payment
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                    id="payment-screenshot"
                  />

                  {!screenshotPreview ? (
                    <label
                      htmlFor="payment-screenshot"
                      className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/25 bg-black/40 px-6 py-8 text-center transition-colors hover:border-sky-400/60 hover:bg-sky-400/[0.04]"
                    >
                      <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-sky-400">
                        <Upload className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium text-white">
                        Tap to choose screenshot
                      </span>
                      <span className="mt-1 text-xs text-zinc-500">
                        JPG, PNG, or WEBP &middot; Max 5 MB
                      </span>
                    </label>
                  ) : (
                    <div className="rounded-2xl border border-white/15 bg-black/40 p-4">
                      <div className="flex flex-col items-center gap-4 sm:flex-row">
                        <img
                          src={screenshotPreview}
                          alt="Uploaded payment screenshot preview"
                          className="h-36 w-auto rounded-xl border border-white/15 object-contain bg-black"
                        />
                        <div className="flex-1 text-center sm:text-left">
                          <p className="text-sm font-medium text-emerald-300">
                            Screenshot ready
                          </p>
                          <p className="mt-0.5 truncate text-xs text-zinc-400">
                            {screenshotFile?.name}
                          </p>
                          <button
                            type="button"
                            onClick={triggerReplaceFile}
                            className="btn-secondary mt-3 !min-h-[38px] !px-4 !text-xs"
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            Replace Screenshot
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {errors.screenshot && (
                    <p className="mt-1.5 text-xs text-rose-400">
                      {errors.screenshot}
                    </p>
                  )}
                </div>

                {/* UPI Transaction ID (UTR) */}
                <div className="mt-5">
                  <label
                    htmlFor="utr"
                    className="mb-1.5 block text-sm font-medium text-white"
                  >
                    UPI Transaction ID (UTR)
                  </label>
                  <input
                    id="utr"
                    type="text"
                    maxLength={30}
                    value={form.utr}
                    onChange={(e) => updateField("utr", e.target.value)}
                    placeholder="e.g. 436219084512"
                    className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 font-mono text-sm tracking-wide text-white placeholder:font-sans placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
                  />
                  {errors.utr && (
                    <p className="mt-1 text-xs text-rose-400">{errors.utr}</p>
                  )}
                </div>

                {errors.submit && (
                  <div
                    role="alert"
                    className="mt-5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
                  >
                    {errors.submit}
                  </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    disabled={isSubmitting}
                    className="btn-secondary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={submitOrder}
                    disabled={!canSubmitPayment}
                    className="btn-primary disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:shadow-none"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        Submit Order
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>

                {!canSubmitPayment && !isSubmitting && (
                  <p className="mt-3 text-right text-xs text-zinc-500">
                    Add both your payment screenshot and UTR to enable Submit Order.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Live Sticky Order Summary */}
        <aside className="glass-card p-6 lg:sticky lg:top-24 sm:p-7">
          <div className="relative mb-5 overflow-hidden rounded-2xl border border-white/10 bg-black">
            <AnimatePresence mode="wait">
              <motion.img
                key={selectedOption.size}
                src={selectedOption.image}
                alt={`AmbiLights preview for ${selectedOption.label} monitor`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="aspect-[16/10] w-full object-cover"
              />
            </AnimatePresence>
          </div>

          <h2 className="mb-4 text-lg font-bold tracking-tight text-white">
            Order Summary
          </h2>

          <div className="space-y-2.5 border-b border-white/10 pb-4 text-sm">
            <div className="flex justify-between text-zinc-400">
              <span>Product</span>
              <span className="font-medium text-white">
                {SITE_CONFIG.brand.name}
              </span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Monitor size</span>
              <span className="font-medium text-white">
                {selectedOption.label}
              </span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Unit price</span>
              <span className="font-medium text-white">
                {formatINR(selectedOption.price)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Quantity</span>
              <span className="font-medium text-white">{form.quantity}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Shipping</span>
              <span className="font-medium text-sky-400">Included</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Delivery</span>
              <span className="font-medium text-white">3–6 days</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Warranty</span>
              <span className="font-medium text-white">6 months</span>
            </div>
          </div>

          <div className="flex items-baseline justify-between pt-4">
            <span className="text-base font-semibold text-white">Total</span>
            <motion.span
              key={displayTotal}
              initial={{ scale: 0.94, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="text-3xl font-bold tracking-[-0.03em] text-white"
            >
              {formatINR(displayTotal)}
            </motion.span>
          </div>

          <p className="mt-4 text-xs text-zinc-500">
            Questions? Call{" "}
            <a
              href={SITE_CONFIG.contact.phones[0].href}
              className="text-zinc-300 underline underline-offset-2"
            >
              {SITE_CONFIG.contact.phones[0].display}
            </a>{" "}
            or{" "}
            <a
              href={SITE_CONFIG.contact.phones[1].href}
              className="text-zinc-300 underline underline-offset-2"
            >
              {SITE_CONFIG.contact.phones[1].display}
            </a>
            .
          </p>
        </aside>
      </div>
    </div>
  );
}
