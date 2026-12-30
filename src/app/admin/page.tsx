import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { SITE_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: `Admin — ${SITE_CONFIG.brand.name}`,
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminDashboard />;
}
