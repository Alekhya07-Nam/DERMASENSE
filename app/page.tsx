import { Header } from "@/components/header"
import { HeroSection } from "@/components/hero-section"
import { FeaturesSection } from "@/components/features-section"
import { HowItWorksSection } from "@/components/how-it-works-section"
import { FeedbackForm } from "@/components/feedback-form"
import { Footer } from "@/components/footer"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />

        {/* Feedback Section */}
        <section className="py-20 bg-muted/50">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-bold mb-4">We'd Love Your Feedback</h2>
                <p className="text-muted-foreground">
                  Help us improve our skin analysis service with your valuable feedback
                </p>
              </div>
              <FeedbackForm />
            </div>
          </div>
        </section>
      </main>
      {/* <Footer /> */}
    </div>
  )
}
