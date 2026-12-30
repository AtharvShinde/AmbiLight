import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { ScrollShowcase } from "@/components/ScrollShowcase";
import { InteractiveDemo } from "@/components/InteractiveDemo";
import { Features } from "@/components/Features";
import { Pricing } from "@/components/Pricing";
import { WarrantyShipping } from "@/components/WarrantyShipping";
import { Reviews } from "@/components/Reviews";
import { FAQ } from "@/components/FAQ";

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <ScrollShowcase />
      <InteractiveDemo />
      <Features />
      <Pricing />
      <WarrantyShipping />
      <Reviews />
      <FAQ />
    </>
  );
}
