"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Sparkles, LogOut, User } from "lucide-react"
import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [username, setUsername] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const checkLoginStatus = () => {
    const storedUsername = localStorage.getItem("username")
    const storedEmail = localStorage.getItem("email")

    if (storedUsername && storedEmail) {
      setUsername(storedUsername)
      setEmail(storedEmail)
      setIsLoggedIn(true)
    } else {
      setUsername(null)
      setEmail(null)
      setIsLoggedIn(false)
    }
  }

  useEffect(() => {
    // Check on initial mount
    checkLoginStatus()
  }, [])

  useEffect(() => {
    // Check when pathname changes (user navigates to different page)
    checkLoginStatus()
  }, [pathname])

  const handleLogout = () => {
    // Clear localStorage
    localStorage.removeItem("token")
    localStorage.removeItem("username")
    localStorage.removeItem("email")

    setUsername(null)
    setEmail(null)
    setIsLoggedIn(false)

    // Redirect to home
    router.push("/")
  }

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 transition-shadow ${isScrolled ? "shadow-sm" : ""
        }`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <span className="text-xl font-semibold">DermaSense</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          <Link href="/" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
            Home
          </Link>
          <Link
            href="/skin-analysis"
            className="text-sm font-medium text-foreground hover:text-primary transition-colors"
          >
            Skin Analysis
          </Link>
          <Link
            href="/environment"
            className="text-sm font-medium text-foreground hover:text-primary transition-colors"
          >
            Environment
          </Link>
          {isLoggedIn && (
            <>
              <Link
                href="/dashboard"
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Dashboard
              </Link>
              <Link
                href="/skin-type"
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Skin Type
              </Link>
              <Link
                href="/suggestions"
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Suggestions
              </Link>
            </>
          )}
          <Link href="/about" className="text-sm font-medium text-foreground hover:text-primary transition-colors">
            About
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-md bg-muted">
                <User className="h-4 w-4" />
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-foreground">{username}</span>
                  <span className="text-xs text-muted-foreground">{email}</span>
                </div>
              </div>
              <Button
                variant="outline"
                className="bg-transparent"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button asChild>
                <Link href="/skin-analysis">Start Scan</Link>
              </Button>
              <Button variant="outline" asChild className="hidden sm:inline-flex bg-transparent">
                <Link href="/sign-in">Sign In</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

