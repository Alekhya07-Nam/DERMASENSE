import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Card, CardContent } from "@/components/ui/card"

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-4xl font-bold mb-6">About DermaSense</h1>

            <Card className="border-2 mb-6">
              <CardContent className="pt-6">
                <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  At DermaSense, we believe everyone deserves access to personalized skincare guidance. Our AI-powered
                  platform makes professional-level skin analysis accessible to everyone, helping you understand your
                  unique skin needs and discover the perfect products for your skin type.
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 mb-6">
              <CardContent className="pt-6">
                <h2 className="text-2xl font-semibold mb-4">Our Technology</h2>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  We use advanced artificial intelligence and machine learning algorithms to analyze your skin with
                  precision. Our technology can identify skin type, detect concerns like acne and dark spots, and
                  provide personalized recommendations based on your unique skin characteristics.
                </p>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardContent className="pt-6">
                <h2 className="text-2xl font-semibold mb-4">Privacy & Security</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Your privacy is our top priority. All your skin analysis data is encrypted and securely stored. We
                  never share your personal information with third parties without your explicit consent.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
