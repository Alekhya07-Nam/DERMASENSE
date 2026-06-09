import type React from "react"
import Link from "next/link"
import { Sparkles } from "lucide-react"

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary/5 via-secondary/5 to-accent/5 p-4">
      <Link href="/" className="flex items-center gap-2 mb-8">
        <span className="text-2xl font-semibold">DermaSense</span>
      </Link>
      {children}
    </div>
  )
}
