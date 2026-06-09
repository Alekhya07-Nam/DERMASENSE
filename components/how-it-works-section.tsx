import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card"
import { Upload, Scan, Sparkles, BarChart3 } from "lucide-react"

const steps = [
  {
    step: 1,
    icon: Upload,
    title: "Upload or take a selfie",
    description: "Capture a clear photo of your face in good lighting for the best results.",
  },
  {
    step: 2,
    icon: Scan,
    title: "AI analyzes skin type & concerns",
    description: "Our advanced AI scans your skin to identify type, concerns, and unique features.",
  },
  {
    step: 3,
    icon: Sparkles,
    title: "Get skincare routine & product suggestions",
    description: "Receive personalized recommendations tailored to your specific skin needs.",
  },
  {
    step: 4,
    icon: BarChart3,
    title: "Track weekly progress",
    description: "Monitor your skin improvements and adjust your routine for optimal results.",
  },
]

export function HowItWorksSection() {
  return (
    <section className="py-20 md:py-28 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Get your personalized skincare routine in four simple steps
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                <Card className="h-full border-2">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0">
                        <div className="flex items-center justify-center size-12 rounded-2xl bg-primary text-primary-foreground font-bold text-xl">
                          {step.step}
                        </div>
                      </div>
                      <div className="flex-1 pt-1">
                        <div className="mb-3 inline-flex items-center justify-center size-10 rounded-xl bg-secondary/20 text-secondary">
                          <step.icon className="size-5" />
                        </div>
                        <CardTitle className="mb-2 text-lg">{step.title}</CardTitle>
                        <CardDescription className="leading-relaxed">{step.description}</CardDescription>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 z-10">
                    <div className="size-8 rounded-full bg-accent/20 flex items-center justify-center">
                      <div className="size-2 rounded-full bg-accent" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
