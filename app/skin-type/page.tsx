"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Loader2, ChevronRight, ChevronLeft, CheckCircle2, Droplets, Sun, Wind } from "lucide-react"

const QUESTIONS = [
    {
        question: "How does your skin feel a few hours after washing your face?",
        options: [
            { text: "Tight and uncomfortable", type: "dry" },
            { text: "Shiny and greasy all over", type: "oily" },
            { text: "Oily in T-zone (forehead, nose, chin), dry on cheeks", type: "combination" },
        ],
    },
    {
        question: "How does your skin look by midday?",
        options: [
            { text: "Dull and flaky", type: "dry" },
            { text: "Very shiny", type: "oily" },
            { text: "Shiny only in some areas", type: "combination" },
        ],
    },
    {
        question: "How visible are your pores?",
        options: [
            { text: "Almost invisible", type: "dry" },
            { text: "Large and visible all over", type: "oily" },
            { text: "Large on the nose, fine elsewhere", type: "combination" },
        ],
    },
    {
        question: "How does your skin react to rich moisturisers?",
        options: [
            { text: "Absorbs quickly, feels comfortable", type: "dry" },
            { text: "Feels heavy and causes breakouts", type: "oily" },
            { text: "Fine on cheeks, breaks out on T-zone", type: "combination" },
        ],
    },
    {
        question: "How often do you experience breakouts?",
        options: [
            { text: "Rarely", type: "dry" },
            { text: "Frequently across the face", type: "oily" },
            { text: "Mainly on forehead, nose, chin", type: "combination" },
        ],
    },
    {
        question: "How does your skin feel after being outdoors?",
        options: [
            { text: "More dry and sensitive", type: "dry" },
            { text: "Very greasy", type: "oily" },
            { text: "Mixed — oily in some areas, fine in others", type: "combination" },
        ],
    },
    {
        question: "Which best describes your overall skin texture?",
        options: [
            { text: "Rough, flaky", type: "dry" },
            { text: "Smooth but overly shiny", type: "oily" },
            { text: "Varies by area", type: "combination" },
        ],
    },
]

const RESULT_META = {
    oily: {
        label: "Oily Skin",
        icon: <Sun className="h-10 w-10" />,
        color: "text-amber-600 dark:text-amber-400",
        bg: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700",
        tips: [
            "Use a gentle, foaming cleanser twice daily",
            "Apply oil-free, non-comedogenic moisturiser",
            "Use salicylic acid or niacinamide serums",
            "Use blotting papers during the day",
            "Avoid heavy creams and oils",
        ],
    },
    dry: {
        label: "Dry Skin",
        icon: <Droplets className="h-10 w-10" />,
        color: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700",
        tips: [
            "Use a cream-based or hydrating cleanser",
            "Apply a rich, thick moisturiser immediately after washing",
            "Look for hyaluronic acid and ceramide-based products",
            "Avoid hot showers — they strip moisture",
            "Use a humidifier in dry indoor environments",
        ],
    },
    combination: {
        label: "Combination Skin",
        icon: <Wind className="h-10 w-10" />,
        color: "text-purple-600 dark:text-purple-400",
        bg: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-700",
        tips: [
            "Use a balanced, gentle cleanser",
            "Apply a lightweight moisturiser overall",
            "Use mattifying products only on the T-zone",
            "Try micellar water for gentle cleansing",
            "Use targeted treatments per zone (serum on dry areas, gel on oily areas)",
        ],
    },
}

export default function SkinTypePage() {
    const [current, setCurrent] = useState(0)
    const [answers, setAnswers] = useState<Record<number, string>>({})
    const [result, setResult] = useState<"oily" | "dry" | "combination" | null>(null)
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)
    const router = useRouter()

    useEffect(() => {
        const token = localStorage.getItem("token")
        if (!token) router.push("/sign-in")
    }, [router])

    const handleSelect = (type: string) => {
        setAnswers(prev => ({ ...prev, [current]: type }))
    }

    const handleNext = () => {
        if (current < QUESTIONS.length - 1) setCurrent(c => c + 1)
        else finishQuiz()
    }

    const handleBack = () => { if (current > 0) setCurrent(c => c - 1) }

    const finishQuiz = () => {
        const counts: Record<string, number> = { oily: 0, dry: 0, combination: 0 }
        Object.values(answers).forEach(t => { counts[t] = (counts[t] || 0) + 1 })
        const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] as "oily" | "dry" | "combination"
        setResult(winner)
        localStorage.setItem("skinType", winner)
        saveToBackend(winner)
    }

    const saveToBackend = async (skinType: string) => {
        const token = localStorage.getItem("token")
        if (!token) return
        setSaving(true)
        try {
            await fetch("http://localhost:8000/skin-type", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ skin_type: skinType, token }),
            })
            setSaved(true)
        } catch (_) { }
        finally { setSaving(false) }
    }

    const meta = result ? RESULT_META[result] : null
    const progress = ((current + 1) / QUESTIONS.length) * 100

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1 py-12">
                <div className="container mx-auto px-4 max-w-2xl">
                    <div className="text-center mb-10">
                        <h1 className="text-3xl font-bold mb-2">Skin Type Classification</h1>
                        <p className="text-muted-foreground">
                            Answer 7 short questions to discover your skin type and get personalised tips.
                        </p>
                    </div>

                    {!result ? (
                        <Card className="border-2">
                            {/* Progress bar */}
                            <div className="h-1.5 bg-muted rounded-t-xl overflow-hidden">
                                <div
                                    className="h-full bg-primary transition-all duration-300"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>

                            <CardHeader>
                                <CardDescription>Question {current + 1} of {QUESTIONS.length}</CardDescription>
                                <CardTitle className="text-lg leading-snug">{QUESTIONS[current].question}</CardTitle>
                            </CardHeader>

                            <CardContent className="space-y-3 pb-6">
                                {QUESTIONS[current].options.map((opt) => {
                                    const selected = answers[current] === opt.type
                                    return (
                                        <button
                                            key={opt.type}
                                            onClick={() => handleSelect(opt.type)}
                                            className={`w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all text-sm font-medium
                        ${selected
                                                    ? "border-primary bg-primary/10 text-primary"
                                                    : "border-border hover:border-primary/50 hover:bg-muted/50"
                                                }`}
                                        >
                                            {opt.text}
                                        </button>
                                    )
                                })}

                                <div className="flex gap-3 pt-3">
                                    <Button
                                        variant="outline"
                                        onClick={handleBack}
                                        disabled={current === 0}
                                        className="flex-1"
                                    >
                                        <ChevronLeft className="h-4 w-4 mr-1" /> Back
                                    </Button>
                                    <Button
                                        onClick={handleNext}
                                        disabled={!answers[current]}
                                        className="flex-1"
                                    >
                                        {current === QUESTIONS.length - 1 ? "See Results" : "Next"}
                                        {current < QUESTIONS.length - 1 && <ChevronRight className="h-4 w-4 ml-1" />}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className={`border-2 ${meta?.bg}`}>
                            <CardContent className="pt-8 pb-8 flex flex-col items-center text-center gap-4">
                                <div className={meta?.color}>{meta?.icon}</div>
                                <div>
                                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-widest">Your skin type</div>
                                    <h2 className={`text-3xl font-bold ${meta?.color}`}>{meta?.label}</h2>
                                </div>

                                {saving ? (
                                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Loader2 className="h-4 w-4 animate-spin" /> Saving result…
                                    </div>
                                ) : saved && (
                                    <div className="flex items-center gap-2 text-sm text-green-600">
                                        <CheckCircle2 className="h-4 w-4" /> Saved to your profile
                                    </div>
                                )}

                                <div className="w-full mt-2 text-left">
                                    <h3 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Skincare Tips for You</h3>
                                    <ul className="space-y-2">
                                        {meta?.tips.map((tip, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm text-foreground/90">
                                                <CheckCircle2 className={`h-4 w-4 flex-shrink-0 mt-0.5 ${meta?.color}`} />
                                                {tip}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="flex gap-3 mt-4 w-full">
                                    <Button variant="outline" onClick={() => { setResult(null); setCurrent(0); setAnswers({}) }} className="flex-1">
                                        Retake Quiz
                                    </Button>
                                    <Button onClick={() => router.push("/suggestions")} className="flex-1">
                                        View Suggestions
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </main>
        </div>
    )
}
