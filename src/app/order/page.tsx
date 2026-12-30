import { Suspense } from "react";
import type { Metadata } from "next";
import { OrderFlow } from "@/components/OrderFlow";
import { SITE_CONFIG } from "@/lib/config";

export const metadata: Metadata = {
  title: `Book / Order — ${SITE_CONFIG.brand.name}`,
  description: `Order your ${SITE_CONFIG.brand.productName}. Choose 22-inch, 24-inch or 27-inch. ${SITE_CONFIG.policies.shipping}. ${SITE_CONFIG.policies.compatibility}`,
};

export default function OrderPage() {
  return (
    <Suspense
      fallback={
        <div className="container-xl py-36 text-center text-zinc-400">
          Loading order form...
        </div>
      }
    >
      <OrderFlow />
    </Suspense>
  );
}
