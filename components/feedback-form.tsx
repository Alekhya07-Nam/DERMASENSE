"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Star, Loader2, Check } from "lucide-react"

export function FeedbackForm() {
    const [email, setEmail] = useState("")
    const [rating, setRating] = useState(5)
    const [message, setMessage] = useState("")
    const [loading, setLoading] = useState(false)
    const [submitted, setSubmitted] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError("")
        setLoading(true)

        try {
            const res = await fetch("http://localhost:8000/feedback", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, rating: parseInt(rating), message }),
            })

            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.detail || "Failed to submit feedback")
            }

            setSubmitted(true)
            setTimeout(() => {
                setSubmitted(false)
                setEmail("")
                setRating(5)
                setMessage("")
            }, 2000)
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    if (submitted) {
        return (
            <Card className="border-2 border-green-500 bg-green-50">
                <CardContent className="flex items-center justify-center gap-3 py-8">
                    <Check className="h-6 w-6 text-green-500" />
                    <p className="text-green-700 font-medium">Thank you for your feedback!</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="border-2">
            <CardHeader>
                <CardTitle>Share Your Feedback</CardTitle>
                <CardDescription>Help us improve by sharing your experience</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="your@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="space-y-3">
                        <Label>Rating</Label>
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setRating(star)}
                                    className={`transition-all ${star <= rating
                                        ? "text-yellow-400 scale-110"
                                        : "text-gray-300 hover:text-yellow-300"
                                        }`}
                                >
                                    <Star className="h-8 w-8 fill-current" />
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="message">Message</Label>
                        <Textarea
                            id="message"
                            placeholder="Tell us what you think..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                            className="min-h-[120px]"
                        />
                    </div>

                    {error && <div className="text-red-500 text-sm">{error}</div>}

                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Submitting...
                            </>
                        ) : (
                            "Submit Feedback"
                        )}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
