import { Hero } from "@/components/marketing/hero";
import { Platforms } from "@/components/marketing/platforms";
import { Features } from "@/components/marketing/features";
import { Privacy } from "@/components/marketing/privacy";
import { Reviews } from "@/components/marketing/reviews";
import { Steps } from "@/components/marketing/steps";
import { Pricing } from "@/components/marketing/pricing";
import { Surfaces } from "@/components/marketing/surfaces";
import { Faq } from "@/components/marketing/faq";
import { Cta } from "@/components/marketing/cta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Platforms />
      <Features />
      <Privacy />
      <Reviews />
      <Steps />
      <Pricing />
      <Surfaces />
      <Faq />
      <Cta />
    </>
  );
}
