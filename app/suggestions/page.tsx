"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Sparkles, Moon, Sun, FlaskConical, ShoppingBag, AlertCircle } from "lucide-react"

type Condition = "acnes" | "blackheads" | "darkspots" | "healthy_skin"
type SkinType = "oily" | "dry" | "combination"

const CONDITION_LABELS: Record<Condition, string> = {
    acnes: "Acne",
    blackheads: "Blackheads",
    darkspots: "Dark Spots",
    healthy_skin: "Healthy Skin",
}

type RoutineItem = { step: string; diy?: string; product?: string }

const SUGGESTIONS: Record<Condition, {
    dayRoutine: RoutineItem[]
    nightRoutine: RoutineItem[]
    products: { name: string; type: string; ingredient: string }[]
}> = {
    acnes: {
        products: [
            { name: "Salicylic Acid Face Wash", type: "Cleanser", ingredient: "2% Salicylic Acid" },
            { name: "Niacinamide Serum", type: "Serum", ingredient: "10% Niacinamide + Zinc" },
            { name: "Oil-Free Moisturiser", type: "Moisturiser", ingredient: "Hyaluronic Acid" },
            { name: "Benzoyl Peroxide Spot Gel", type: "Spot Treatment", ingredient: "2.5% Benzoyl Peroxide" },
            { name: "Mineral Sunscreen SPF 50", type: "Sunscreen", ingredient: "Zinc Oxide" },
        ],
        dayRoutine: [
            { step: "Cleanse", diy: "Honey & turmeric face wash", product: "Salicylic acid cleanser" },
            { step: "Tone", diy: "Apple cider vinegar diluted 1:4 with water", product: "Witch hazel toner" },
            { step: "Serum", product: "Niacinamide serum" },
            { step: "Moisturise", product: "Oil-free gel moisturiser" },
            { step: "Protect", product: "SPF 50 mineral sunscreen" },
        ],
        nightRoutine: [
            { step: "Cleanse", diy: "Oat & yogurt cleanser", product: "Gentle foam cleanser" },
            { step: "Exfoliate (2-3x weekly)", diy: "Sugar & honey scrub", product: "AHA/BHA chemical exfoliant" },
            { step: "Spot treat", diy: "Raw garlic juice on spots (careful)", product: "Benzoyl peroxide spot gel" },
            { step: "Moisturise", diy: "Aloe vera gel as overnight mask", product: "Lightweight night cream" },
        ],
    },
    blackheads: {
        products: [
            { name: "Pore-Cleansing Face Wash", type: "Cleanser", ingredient: "Charcoal + Kaolin Clay" },
            { name: "BHA Exfoliant", type: "Exfoliant", ingredient: "2% Salicylic Acid" },
            { name: "Clay Mask", type: "Mask", ingredient: "Bentonite Clay" },
            { name: "Retinol Serum", type: "Serum", ingredient: "0.25% Retinol" },
            { name: "Non-comedogenic Moisturiser", type: "Moisturiser", ingredient: "Glycerin" },
        ],
        dayRoutine: [
            { step: "Cleanse", diy: "Baking soda & water paste (gentle)", product: "Charcoal face wash" },
            { step: "Tone", diy: "Green tea toner (cooled tea)", product: "Pore-minimising toner" },
            { step: "Serum", product: "BHA exfoliant serum" },
            { step: "Moisturise", product: "Non-comedogenic gel moisturiser" },
            { step: "Protect", product: "Oil-free SPF 40+" },
        ],
        nightRoutine: [
            { step: "Double Cleanse", diy: "Oil cleanse with jojoba, then gentle cleanser", product: "Micellar water → foam cleanser" },
            { step: "Clay Mask (weekly)", diy: "Multani mitti + rose water mask", product: "Bentonite clay mask" },
            { step: "Exfoliate (2x weekly)", product: "2% Salicylic acid pads" },
            { step: "Moisturise", product: "Lightweight retinol night serum" },
        ],
    },
    darkspots: {
        products: [
            { name: "Vitamin C Serum", type: "Serum", ingredient: "15% L-Ascorbic Acid" },
            { name: "Alpha Arbutin Serum", type: "Serum", ingredient: "2% Alpha Arbutin" },
            { name: "Brightening Moisturiser", type: "Moisturiser", ingredient: "Kojic Acid + Hyaluronic Acid" },
            { name: "SPF 50+ Sunscreen", type: "Sunscreen", ingredient: "Broad Spectrum UVA/UVB" },
            { name: "Retinol Night Serum", type: "Night Serum", ingredient: "0.5% Retinol" },
        ],
        dayRoutine: [
            { step: "Cleanse", diy: "Lemon juice diluted in rose water (gentle)", product: "Brightening face wash" },
            { step: "Vitamin C Serum", diy: "Tomato juice as spot treatment", product: "Vitamin C serum" },
            { step: "Moisturise", product: "SPF-infused brightening moisturiser" },
            { step: "Protect", product: "SPF 50 broad-spectrum sunscreen (critical!)" },
        ],
        nightRoutine: [
            { step: "Cleanse", diy: "Milk & honey cleanse", product: "Gentle micellar cleanser" },
            { step: "Exfoliate (2x weekly)", diy: "Papaya enzyme mask", product: "AHA (glycolic acid) toner" },
            { step: "Serum", diy: "Potato juice on spots", product: "Alpha arbutin or retinol serum" },
            { step: "Moisturise", diy: "Turmeric + coconut oil mask", product: "Rich night cream" },
        ],
    },
    healthy_skin: {
        products: [
            { name: "Gentle Hydrating Cleanser", type: "Cleanser", ingredient: "Ceramides + Niacinamide" },
            { name: "Hyaluronic Acid Serum", type: "Serum", ingredient: "Hyaluronic Acid (multi-weight)" },
            { name: "Lightweight Moisturiser", type: "Moisturiser", ingredient: "Squalane + Peptides" },
            { name: "SPF 30+ Daily Sunscreen", type: "Sunscreen", ingredient: "Broad Spectrum" },
            { name: "Face Oil (optional)", type: "Extra Nourishment", ingredient: "Rosehip or Jojoba Oil" },
        ],
        dayRoutine: [
            { step: "Cleanse", diy: "Rose water & milk gentle cleanse", product: "Ceramide gel cleanser" },
            { step: "Tone", diy: "Cucumber water toner", product: "Balancing toner" },
            { step: "Serum", product: "Hyaluronic acid serum" },
            { step: "Moisturise", product: "Lightweight daily moisturiser" },
            { step: "Protect", product: "SPF 30+ sunscreen" },
        ],
        nightRoutine: [
            { step: "Cleanse", diy: "Coconut oil massage & rinse", product: "Gentle night cleanser" },
            { step: "Tone", diy: "Rose water spray", product: "Essence or hydrating toner" },
            { step: "Serum", diy: "Aloe vera gel overnight", product: "Peptide or retinol serum (weekly)" },
            { step: "Moisturise", product: "Night cream or sleeping mask" },
        ],
    },
}

export default function SuggestionsPage() {
    const [condition, setCondition] = useState<Condition | null>(null)
    const [skinType, setSkinType] = useState<SkinType | null>(null)
    const [activeTab, setActiveTab] = useState<"products" | "day" | "night">("products")
    const router = useRouter()

    useEffect(() => {
        const token = localStorage.getItem("token")
        if (!token) { router.push("/sign-in"); return }
        const cond = localStorage.getItem("lastCondition") as Condition | null
        const st = localStorage.getItem("skinType") as SkinType | null
        setCondition(cond || "acnes")
        setSkinType(st)
    }, [router])

    if (!condition) return null

    const data = SUGGESTIONS[condition]

    return (
        <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1 py-12">
                <div className="container mx-auto px-4 max-w-4xl">
                    {/* Page Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-1.5 rounded-full text-sm font-medium mb-3">
                            <Sparkles className="h-4 w-4" />
                            Personalised for You
                        </div>
                        <h1 className="text-3xl font-bold mb-2">Skincare Suggestions</h1>
                        <p className="text-muted-foreground">
                            Based on your last analysis: <span className="font-semibold text-foreground">{CONDITION_LABELS[condition]}</span>
                            {skinType && <> &bull; <span className="capitalize font-semibold text-foreground">{skinType} Skin</span></>}
                        </p>
                    </div>

                    {/* Condition selector */}
                    <div className="flex flex-wrap gap-2 justify-center mb-8">
                        {(Object.keys(CONDITION_LABELS) as Condition[]).map(c => (
                            <button
                                key={c}
                                onClick={() => setCondition(c)}
                                className={`px-4 py-1.5 rounded-full text-sm font-medium border-2 transition-all
                  ${condition === c ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/60"}`}
                            >
                                {CONDITION_LABELS[c]}
                            </button>
                        ))}
                    </div>

                    {/* Tabs */}
                    <div className="flex gap-2 mb-6 border-b">
                        {[
                            { key: "products", label: "Products", icon: <ShoppingBag className="h-4 w-4" /> },
                            { key: "day", label: "Day Routine", icon: <Sun className="h-4 w-4" /> },
                            { key: "night", label: "Night Routine", icon: <Moon className="h-4 w-4" /> },
                        ].map(({ key, label, icon }) => (
                            <button
                                key={key}
                                onClick={() => setActiveTab(key as typeof activeTab)}
                                className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-all -mb-px
                  ${activeTab === key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
                            >
                                {icon} {label}
                            </button>
                        ))}
                    </div>

                    {/* Products tab */}
                    {activeTab === "products" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {data.products.map((p, i) => (
                                <Card key={i} className="border-2 hover:border-primary/60 transition-all">
                                    <CardContent className="pt-5 pb-5">
                                        <div className="flex items-start gap-3">
                                            <div className="p-2 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                                <ShoppingBag className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <div className="text-xs text-muted-foreground mb-0.5">{p.type}</div>
                                                <div className="font-semibold text-sm">{p.name}</div>
                                                <div className="text-xs text-primary mt-1 font-medium">Key: {p.ingredient}</div>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    {/* Day Routine tab */}
                    {activeTab === "day" && (
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-amber-600 mb-4">
                                <Sun className="h-5 w-5" />
                                <h2 className="font-semibold">Morning Routine</h2>
                            </div>
                            {data.dayRoutine.map((item, i) => (
                                <Card key={i} className="border-2">
                                    <CardContent className="py-4 flex gap-4">
                                        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 flex items-center justify-center text-sm font-bold">
                                            {i + 1}
                                        </div>
                                        <div>
                                            <div className="font-semibold text-sm mb-1">{item.step}</div>
                                            {item.product && (
                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <ShoppingBag className="h-3 w-3" />
                                                    {item.product}
                                                </div>
                                            )}
                                            {item.diy && (
                                                <div className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400 mt-0.5">
                                                    <FlaskConical className="h-3 w-3" />
                                                    DIY: {item.diy}
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    {/* Night Routine tab */}
                    {activeTab === "night" && (
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-indigo-600 mb-4">
                                <Moon className="h-5 w-5" />
                                <h2 className="font-semibold">Night Routine</h2>
                            </div>
                            {data.nightRoutine.map((item, i) => (
                                <Card key={i} className="border-2">
                                    <CardContent className="py-4 flex gap-4">
                                        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 flex items-center justify-center text-sm font-bold">
                                            {i + 1}
                                        </div>
                                        <div>
                                            <div className="font-semibold text-sm mb-1">{item.step}</div>
                                            {item.product && (
                                                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                    <ShoppingBag className="h-3 w-3" />
                                                    {item.product}
                                                </div>
                                            )}
                                            {item.diy && (
                                                <div className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400 mt-0.5">
                                                    <FlaskConical className="h-3 w-3" />
                                                    DIY: {item.diy}
                                                </div>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    {/* Skin analysis CTA */}
                    <div className="mt-10 p-5 rounded-2xl border-2 border-dashed border-muted-foreground/30 text-center">
                        <AlertCircle className="h-6 w-6 text-muted-foreground mx-auto mb-2" />
                        <p className="text-sm text-muted-foreground mb-3">
                            These are general suggestions. Results may vary. Always consult a dermatologist for persistent skin concerns.
                        </p>
                        <div className="flex gap-3 justify-center">
                            <Button size="sm" variant="outline" onClick={() => router.push("/skin-analysis")}>New Analysis</Button>
                            <Button size="sm" onClick={() => router.push("/skin-type")}>Update Skin Type</Button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    )
}
