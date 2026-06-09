import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card"
import { Sparkles, Zap, ShoppingBag, Cloud, TrendingUp } from "lucide-react"

const features = [
  {
    icon: Sparkles,
    title: "AI Skin Type Detection",
    description: "Advanced AI analyzes your skin to accurately identify your unique skin type and characteristics.",
  },
  {
    icon: Zap,
    title: "Acne & Skin Concern Analysis",
    description: "Detect acne, dark spots, fine lines, and other skin concerns with precision AI analysis.",
  },
  {
    icon: ShoppingBag,
    title: "Personalized Product Recommendations",
    description: "Get tailored product suggestions based on your skin type, concerns, and preferences.",
  },
  {
    icon: Cloud,
    title: "Environmental Alerts",
    description: "Stay informed about UV levels, humidity, and air quality that affect your skin health.",
  },
  {
    icon: TrendingUp,
    title: "Progress Tracking Dashboard",
    description: "Monitor your skin journey with weekly progress tracking and visual improvements.",
  },
]

export function FeaturesSection() {
  return (
    <section className="py-20 md:py-28">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Why DermaSense?</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="group hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-2"
            >
              <CardContent className="pt-6">
                <div className="mb-4 inline-flex items-center justify-center size-12 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <feature.icon className="size-6" />
                </div>
                <CardTitle className="mb-2 text-lg">{feature.title}</CardTitle>
                <CardDescription className="leading-relaxed">{feature.description}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
