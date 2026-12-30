"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Download,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  PAYMENT_BUCKET,
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase";
import { formatINR } from "@/lib/config";

type PaymentStatus = "Pending" | "Verified" | "Rejected";
type OrderStatus = "New" | "Packed" | "Shipped" | "Delivered" | "Cancelled";
type SortKey = "date_desc" | "date_asc" | "amount_desc" | "amount_asc" | "name_asc";
type DateRange = "all" | "today" | "7d" | "30d";

interface OrderRow {
  id: string;
  order_code: string;
  created_at: string;
  full_name: string;
  mobile: string;
  email: string | null;
  address: string;
  city: string;
  pincode: string;
  monitor_size: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  utr: string;
  screenshot_path: string;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  notes: string | null;
  signedUrl?: string;
}

const PAYMENT_STATUSES: PaymentStatus[] = ["Pending", "Verified", "Rejected"];
const ORDER_STATUSES: OrderStatus[] = [
  "New",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function csvEscape(value: string | number | null | undefined): string {
  const raw = String(value ?? "");
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw.trimStart()) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Login form state (never hardcoded!)
  const [loginId, setLoginId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Orders & UI state
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Filters & sorting
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<DateRange>("all");
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("date_desc");

  // Full screenshot lightbox
  const [activeScreenshot, setActiveScreenshot] = useState<{
    url: string;
    orderCode: string;
    utr: string;
  } | null>(null);

  const fetchOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    setDashboardError(null);
    try {
      const supabase = getSupabaseClient();

      // Verify caller is registered in public.admins
      const { data: adminCheck, error: adminErr } = await supabase
        .from("admins")
        .select("user_id")
        .maybeSingle();

      if (adminErr || !adminCheck) {
        await supabase.auth.signOut();
        setUserEmail(null);
        setOrders([]);
        setLoginError(
          "This account is not authorized as an admin. Add your user UUID to public.admins in Supabase."
        );
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const rows = (data ?? []) as OrderRow[];

      // Create short-lived signed URLs for private payment screenshots
      const withUrls = await Promise.all(
        rows.map(async (row) => {
          if (!row.screenshot_path) return row;
          const { data: signed } = await supabase.storage
            .from(PAYMENT_BUCKET)
            .createSignedUrl(row.screenshot_path, 3600);
          return { ...row, signedUrl: signed?.signedUrl };
        })
      );

      setOrders(withUrls);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : "Failed to load orders."
      );
    } finally {
      setIsLoadingOrders(false);
    }
  }, []);

  // Check existing session on mount
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthChecked(true);
      return;
    }

    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setUserEmail(data.session.user.email ?? "Admin");
        fetchOrders();
      }
      setAuthChecked(true);
    });
  }, [fetchOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      setLoginError(
        "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local."
      );
      return;
    }
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginId.trim(),
        password: loginPassword,
      });
      if (error) throw error;
      if (!data.user) throw new Error("Unable to sign in.");
      setUserEmail(data.user.email ?? "Admin");
      setLoginPassword("");
      await fetchOrders();
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Invalid login credentials."
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured) {
      await getSupabaseClient().auth.signOut();
    }
    setUserEmail(null);
    setOrders([]);
  };

  const updateOrderStatusField = async (
    id: string,
    field: "payment_status" | "order_status",
    value: PaymentStatus | OrderStatus
  ) => {
    setUpdatingId(id);
    setDashboardError(null);
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from("orders")
        .update({ [field]: value })
        .eq("id", id);

      if (error) throw error;

      setOrders((prev) =>
        prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
      );
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : "Could not update order status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // Detect repeated UTR numbers
  const utrCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of orders) {
      const key = row.utr.trim().toUpperCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [orders]);

  // Summary metrics
  const summary = useMemo(() => {
    const totalOrders = orders.length;
    const pendingPayment = orders.filter(
      (o) => o.payment_status === "Pending"
    ).length;
    const verified = orders.filter(
      (o) => o.payment_status === "Verified"
    ).length;
    const verifiedRevenue = orders
      .filter((o) => o.payment_status === "Verified")
      .reduce((acc, o) => acc + o.total_amount, 0);
    const duplicateUtrs = orders.filter(
      (o) => (utrCounts.get(o.utr.trim().toUpperCase()) ?? 0) > 1
    ).length;

    return {
      totalOrders,
      pendingPayment,
      verified,
      verifiedRevenue,
      duplicateUtrs,
    };
  }, [orders, utrCounts]);

  // Filtered + sorted rows
  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const list = orders.filter((row) => {
      if (paymentFilter !== "all" && row.payment_status !== paymentFilter) {
        return false;
      }
      if (orderFilter !== "all" && row.order_status !== orderFilter) {
        return false;
      }
      if (duplicatesOnly) {
        const count = utrCounts.get(row.utr.trim().toUpperCase()) ?? 0;
        if (count < 2) return false;
      }
      if (dateFilter !== "all") {
        const ts = new Date(row.created_at).getTime();
        if (dateFilter === "today" && ts < startOfToday.getTime()) return false;
        if (dateFilter === "7d" && now - ts > 7 * 86400000) return false;
        if (dateFilter === "30d" && now - ts > 30 * 86400000) return false;
      }
      if (q) {
        const haystack = [
          row.order_code,
          row.full_name,
          row.mobile,
          row.email ?? "",
          row.address,
          row.city,
          row.pincode,
          row.utr,
          row.notes ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "date_asc":
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        case "amount_desc":
          return b.total_amount - a.total_amount;
        case "amount_asc":
          return a.total_amount - b.total_amount;
        case "name_asc":
          return a.full_name.localeCompare(b.full_name);
        case "date_desc":
        default:
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
      }
    });
  }, [
    orders,
    search,
    paymentFilter,
    orderFilter,
    dateFilter,
    duplicatesOnly,
    sortBy,
    utrCounts,
  ]);

  const exportCsv = () => {
    const headers = [
      "Order ID",
      "Date",
      "Name",
      "Mobile",
      "Email",
      "Address",
      "City",
      "PIN",
      "Size",
      "Quantity",
      "Amount",
      "UTR",
      "Duplicate UTR",
      "Payment Status",
      "Order Status",
      "Notes",
    ];
    const lines = [
      headers.map(csvEscape).join(","),
      ...filteredOrders.map((row) =>
        [
          row.order_code,
          formatDate(row.created_at),
          row.full_name,
          row.mobile,
          row.email ?? "",
          row.address,
          row.city,
          row.pincode,
          `${row.monitor_size}-inch`,
          row.quantity,
          row.total_amount,
          row.utr,
          (utrCounts.get(row.utr.trim().toUpperCase()) ?? 0) > 1 ? "YES" : "NO",
          row.payment_status,
          row.order_status,
          row.notes ?? "",
        ]
          .map(csvEscape)
          .join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ambilights-orders-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!authChecked) {
    return (
      <div className="container-xl flex min-h-[70vh] items-center justify-center pt-24">
        <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
      </div>
    );
  }

  // Login Screen
  if (!userEmail) {
    return (
      <div className="container-xl flex min-h-[82vh] items-center justify-center pb-20 pt-28">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card w-full max-w-md p-7 sm:p-9"
        >
          <div className="mb-6 text-center">
            <span className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-400/10 text-sky-400">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Admin Login
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Sign in with your Supabase admin account to manage orders.
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-amber-400/35 bg-amber-400/10 p-3.5 text-xs text-amber-200">
              Supabase environment variables are not set yet. Add{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
              <code>.env.local</code>.
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-id"
                className="mb-1.5 block text-sm font-medium text-white"
              >
                Admin ID (Email)
              </label>
              <input
                id="admin-id"
                type="email"
                required
                autoComplete="username"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="Enter your admin email"
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-medium text-white"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-h-[46px] w-full rounded-xl border border-white/15 bg-black/50 px-4 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {loginError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-rose-500/10 p-3 text-xs text-rose-200"
              >
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="btn-primary w-full"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                "Sign In"
              )}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  // Admin Orders Dashboard
  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-20 pt-24 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="eyebrow !mb-1">Admin Panel</span>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Orders &amp; Payments
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Signed in as {userEmail}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={fetchOrders}
            disabled={isLoadingOrders}
            className="btn-secondary !min-h-[40px] !px-4 !text-xs"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoadingOrders ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredOrders.length === 0}
            className="btn-secondary !min-h-[40px] !px-4 !text-xs disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary !min-h-[40px] !px-4 !text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Summary Counts */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="glass-card p-4">
          <p className="text-xs text-zinc-400">Total Orders</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {summary.totalOrders}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-zinc-400">Pending Payment</p>
          <p className="mt-1 text-2xl font-bold text-amber-300">
            {summary.pendingPayment}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-zinc-400">Verified Orders</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">
            {summary.verified}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-zinc-400">Verified Revenue</p>
          <p className="mt-1 text-2xl font-bold text-sky-400">
            {formatINR(summary.verifiedRevenue)}
          </p>
        </div>
        <div className="glass-card p-4">
          <p className="text-xs text-zinc-400">Repeated UTR Flags</p>
          <p
            className={`mt-1 text-2xl font-bold ${
              summary.duplicateUtrs > 0 ? "text-rose-400" : "text-zinc-300"
            }`}
          >
            {summary.duplicateUtrs}
          </p>
        </div>
      </div>

      {/* Search, Filters & Sort Bar */}
      <div className="glass-card mb-5 grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-[1.5fr_repeat(4,1fr)_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, mobile, city, PIN, UTR..."
            className="min-h-[40px] w-full rounded-xl border border-white/15 bg-black/50 pl-10 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          aria-label="Filter by payment status"
          className="min-h-[40px] rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
        >
          <option value="all">Payment: All</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              Payment: {s}
            </option>
          ))}
        </select>

        <select
          value={orderFilter}
          onChange={(e) => setOrderFilter(e.target.value)}
          aria-label="Filter by order status"
          className="min-h-[40px] rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
        >
          <option value="all">Order: All</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              Order: {s}
            </option>
          ))}
        </select>

        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as DateRange)}
          aria-label="Filter by date"
          className="min-h-[40px] rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
        >
          <option value="all">Date: All time</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortKey)}
          aria-label="Sort orders"
          className="min-h-[40px] rounded-xl border border-white/15 bg-black/50 px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
        >
          <option value="date_desc">Sort: Newest</option>
          <option value="date_asc">Sort: Oldest</option>
          <option value="amount_desc">Sort: Amount high</option>
          <option value="amount_asc">Sort: Amount low</option>
          <option value="name_asc">Sort: Name A–Z</option>
        </select>

        <label className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-black/40 px-3 text-xs font-medium text-zinc-200">
          <input
            type="checkbox"
            checked={duplicatesOnly}
            onChange={(e) => setDuplicatesOnly(e.target.checked)}
            className="h-4 w-4 accent-rose-400"
          />
          Duplicates only
        </label>
      </div>

      {dashboardError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          {dashboardError}
        </div>
      )}

      {/* Spreadsheet-style Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1380px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                <th className="px-3 py-3">Order ID</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Mobile</th>
                <th className="px-3 py-3">Email</th>
                <th className="px-3 py-3">Address</th>
                <th className="px-3 py-3">City</th>
                <th className="px-3 py-3">PIN</th>
                <th className="px-3 py-3">Size</th>
                <th className="px-3 py-3">Qty</th>
                <th className="px-3 py-3">Amount</th>
                <th className="px-3 py-3">UTR</th>
                <th className="px-3 py-3">Screenshot</th>
                <th className="px-3 py-3">Payment Status</th>
                <th className="px-3 py-3">Order Status</th>
                <th className="px-3 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {isLoadingOrders && orders.length === 0 ? (
                <tr>
                  <td
                    colSpan={16}
                    className="px-4 py-12 text-center text-zinc-400"
                  >
                    <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-sky-400" />
                    Loading orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={16}
                    className="px-4 py-12 text-center text-zinc-400"
                  >
                    No orders match your current filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((row) => {
                  const utrCount =
                    utrCounts.get(row.utr.trim().toUpperCase()) ?? 1;
                  const isDuplicate = utrCount > 1;
                  const isBusy = updatingId === row.id;

                  return (
                    <tr
                      key={row.id}
                      className={`align-top transition-colors hover:bg-white/[0.03] ${
                        isDuplicate ? "bg-rose-500/[0.06]" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-3 py-3 font-mono font-semibold text-sky-400">
                        {row.order_code}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-zinc-400">
                        {formatDate(row.created_at)}
                      </td>
                      <td className="px-3 py-3 font-medium text-white">
                        {row.full_name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-zinc-200">
                        {row.mobile}
                      </td>
                      <td className="px-3 py-3 text-zinc-400">
                        {row.email || "—"}
                      </td>
                      <td className="max-w-[200px] px-3 py-3 text-zinc-300">
                        {row.address}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-zinc-200">
                        {row.city}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-zinc-200">
                        {row.pincode}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-zinc-200">
                        {row.monitor_size}&quot;
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-zinc-200">
                        {row.quantity}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-white">
                        {formatINR(row.total_amount)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="font-mono text-zinc-200">{row.utr}</div>
                        {isDuplicate && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[10px] font-semibold text-rose-200">
                            <AlertTriangle className="h-3 w-3" />
                            Repeated ({utrCount}x)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {row.signedUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveScreenshot({
                                url: row.signedUrl!,
                                orderCode: row.order_code,
                                utr: row.utr,
                              })
                            }
                            className="overflow-hidden rounded-lg border border-white/20 bg-black transition hover:border-sky-400"
                            title="Click to view full screenshot"
                          >
                            <img
                              src={row.signedUrl}
                              alt={`Payment screenshot for ${row.order_code}`}
                              className="h-11 w-11 object-cover"
                            />
                          </button>
                        ) : (
                          <span className="text-zinc-500">N/A</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <select
                          disabled={isBusy}
                          value={row.payment_status}
                          onChange={(e) =>
                            updateOrderStatusField(
                              row.id,
                              "payment_status",
                              e.target.value as PaymentStatus
                            )
                          }
                          aria-label={`Payment status for ${row.order_code}`}
                          className={`rounded-lg border px-2 py-1.5 text-xs font-medium focus:outline-none ${
                            row.payment_status === "Verified"
                              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                              : row.payment_status === "Rejected"
                                ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                                : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                          }`}
                        >
                          {PAYMENT_STATUSES.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-[#111118] text-white"
                            >
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          disabled={isBusy}
                          value={row.order_status}
                          onChange={(e) =>
                            updateOrderStatusField(
                              row.id,
                              "order_status",
                              e.target.value as OrderStatus
                            )
                          }
                          aria-label={`Order status for ${row.order_code}`}
                          className="rounded-lg border border-white/20 bg-black/60 px-2 py-1.5 text-xs font-medium text-white focus:border-sky-400 focus:outline-none"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option
                              key={s}
                              value={s}
                              className="bg-[#111118] text-white"
                            >
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="max-w-[180px] px-3 py-3 text-zinc-400">
                        {row.notes || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Screenshot Modal */}
      <AnimatePresence>
        {activeScreenshot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveScreenshot(null)}
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/92 p-4 backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-label="Payment screenshot preview"
          >
            <button
              type="button"
              onClick={() => setActiveScreenshot(null)}
              aria-label="Close screenshot preview"
              className="fixed right-5 top-5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl text-center"
            >
              <img
                src={activeScreenshot.url}
                alt={`Full payment screenshot for ${activeScreenshot.orderCode}`}
                className="mx-auto max-h-[80vh] w-auto rounded-2xl border border-white/15 bg-black"
              />
              <p className="mt-3 text-sm text-zinc-300">
                <strong className="font-mono text-sky-400">
                  {activeScreenshot.orderCode}
                </strong>{" "}
                &middot; UTR:{" "}
                <span className="font-mono text-white">
                  {activeScreenshot.utr}
                </span>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
