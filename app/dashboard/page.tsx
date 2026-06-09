"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Loader2, Activity, BarChart2, Clock, AlertCircle, CheckCircle2, Flame, Droplet, Eye } from "lucide-react"

type AnalysisRecord = {
    disease: string
    confidence: number
    filename: string
    created_at: string
}

const CONDITION_META: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
    acnes: { label: "Acne", color: "text-red-600", bg: "bg-red-100 dark:bg-red-900/30", icon: <Flame className="h-4 w-4" /> },
    blackheads: { label: "Blackheads", color: "text-gray-700 dark:text-gray-300", bg: "bg-gray-100 dark:bg-gray-800", icon: <Eye className="h-4 w-4" /> },
    darkspots: { label: "Dark Spots", color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-100 dark:bg-amber-900/30", icon: <Droplet className="h-4 w-4" /> },
    healthy_skin: { label: "Healthy Skin", color: "text-green-700 dark:text-green-400", bg: "bg-green-100 dark:bg-green-900/30", icon: <CheckCircle2 className="h-4 w-4" /> },
}

function getConfidenceColor(confidence: number) {
    if (confidence >= 75) return "bg-green-500"
    if (confidence >= 50) return "bg-yellow-500"
    return "bg-red-500"
}

function formatDate(iso: string) {
    try {
        return new Date(iso).toLocaleString("en-IN", {
            day: "2-digit", month: "short", year: "numeric",
            hour: "2-digit", minute: "2-digit"
        })
    } catch {
        return iso
    }
}

export default function DashboardPage() {
    const [history, setHistory] = useState<AnalysisRecord[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const router = useRouter()

    useEffect(() => {
        const token = localStorage.getItem("token")
        if (!token) { router.push("/sign-in"); return }

        fetch(`http://localhost:8000/history?token=${token}`)
            .then(r => {
                if (!r.ok) throw new Error("Not authorised")
                return r.json()
            })
            .then(data => setHistory(data.history || []))
            .catch(e => setError(e.message))
            .finally(() => setLoading(false))
    }, [router])

    // Build frequency map for bar chart
    const freq: Record<string, number> = {}
    history.forEach(h => { freq[h.disease] = (freq[h.disease] || 0) + 1 })
    const maxFreq = Math.max(...Object.values(freq), 1)

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    )

    if (error) return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <div className="flex-1 flex flex-col items-center justify-center gap-4">
                <AlertCircle className="h-12 w-12 text-red-500" />
                <p className="text-lg font-medium">{error}</p>
                <Button onClick={() => router.push("/sign-in")}>Sign In</Button>
            </div>
        </div>
    )

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1 py-12">
                <div className="container mx-auto px-4 max-w-5xl">
                    {/* Page Header */}
                    <div className="mb-10">
                        <h1 className="text-3xl font-bold flex items-center gap-2">
                            <Activity className="h-7 w-7 text-primary" />
                            Skin Progress Dashboard
                        </h1>
                        <p className="text-muted-foreground mt-1">Track your skin health journey over time</p>
                    </div>

                    {/* Stats row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        <Card className="border-2">
                            <CardContent className="pt-6">
                                <div className="text-3xl font-bold text-primary">{history.length}</div>
                                <div className="text-sm text-muted-foreground mt-1">Total Analyses</div>
                            </CardContent>
                        </Card>
                        {Object.entries(freq).map(([cond, count]) => {
                            const meta = CONDITION_META[cond]
                            return (
                                <Card key={cond} className={`border-2 ${meta?.bg || ""}`}>
                                    <CardContent className="pt-6">
                                        <div className={`text-3xl font-bold ${meta?.color || ""}`}>{count}</div>
                                        <div className="text-sm text-muted-foreground mt-1">{meta?.label || cond}</div>
                                    </CardContent>
                                </Card>
                            )
                        })}
                    </div>

                    {history.length === 0 ? (
                        <Card className="border-2 border-dashed">
                            <CardContent className="py-16 flex flex-col items-center gap-3 text-center">
                                <BarChart2 className="h-12 w-12 text-muted-foreground/50" />
                                <h3 className="text-lg font-semibold">No analyses yet</h3>
                                <p className="text-muted-foreground text-sm max-w-sm">
                                    Go to the Skin Analysis page to upload your first photo and see results here.
                                </p>
                                <Button onClick={() => router.push("/skin-analysis")} className="mt-2">
                                    Start Analysis
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Frequency chart */}
                            <Card className="border-2 lg:col-span-1">
                                <CardHeader>
                                    <CardTitle className="text-base">Condition Frequency</CardTitle>
                                    <CardDescription>How often each condition was detected</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {Object.entries(freq).map(([cond, count]) => {
                                        const meta = CONDITION_META[cond]
                                        const pct = Math.round((count / maxFreq) * 100)
                                        return (
                                            <div key={cond}>
                                                <div className="flex justify-between text-sm mb-1">
                                                    <span className={`font-medium ${meta?.color || ""}`}>{meta?.label || cond}</span>
                                                    <span className="text-muted-foreground">{count}x</span>
                                                </div>
                                                <div className="h-2 bg-muted rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all ${meta?.color?.replace("text-", "bg-") || "bg-primary"}`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )
                                    })}
                                </CardContent>
                            </Card>

                            {/* Timeline */}
                            <Card className="border-2 lg:col-span-2">
                                <CardHeader>
                                    <CardTitle className="text-base flex items-center gap-2">
                                        <Clock className="h-4 w-4" /> Analysis History
                                    </CardTitle>
                                    <CardDescription>Your most recent {history.length} scan{history.length !== 1 ? "s" : ""}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                                        {history.map((record, i) => {
                                            const meta = CONDITION_META[record.disease]
                                            const confColor = getConfidenceColor(record.confidence * 100)
                                            return (
                                                <div
                                                    key={i}
                                                    className={`flex items-center gap-3 p-3 rounded-xl border ${meta?.bg || "bg-muted/40"}`}
                                                >
                                                    <div className={`flex-shrink-0 p-2 rounded-lg ${meta?.bg || ""} ${meta?.color || ""}`}>
                                                        {meta?.icon}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className={`text-sm font-semibold ${meta?.color || ""}`}>
                                                            {meta?.label || record.disease}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground truncate">{record.filename}</div>
                                                    </div>
                                                    <div className="flex flex-col items-end gap-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full rounded-full ${confColor}`}
                                                                    style={{ width: `${Math.round(record.confidence * 100)}%` }}
                                                                />
                                                            </div>
                                                            <span className="text-xs font-medium text-muted-foreground">
                                                                {Math.round(record.confidence * 100)}%
                                                            </span>
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">{formatDate(record.created_at)}</div>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}
