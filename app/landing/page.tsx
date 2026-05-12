import { SiteNav } from "@/components/site/site-nav"
import { Hero } from "@/components/site/hero"
import { Features } from "@/components/site/features"
import { HowItWorks } from "@/components/site/how-it-works"
import { Roles } from "@/components/site/roles"
import { CTA } from "@/components/site/cta"
import { SiteFooter } from "@/components/site/site-footer"

export default function LandingPage() {
  return (
    <main className="flex min-h-svh flex-col bg-background">
      <SiteNav />
      <Hero />
      <Features />
      <HowItWorks />
      <Roles />
      <CTA />
      <SiteFooter />
    </main>
  )
}
