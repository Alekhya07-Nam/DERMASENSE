"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DisclaimerModal } from "@/components/disclaimer-modal"
import { Upload, Camera, X, Loader2, AlertCircle, RotateCw, CheckCircle2, Info } from "lucide-react"

const CONDITION_LABELS: Record<string, string> = {
  acnes: "Acne",
  blackheads: "Blackheads",
  darkspots: "Dark Spots",
  wrinkles: "Wrinkles",
}
function getConfidenceMeta(score: number) {
  if (score >= 75) return { color: "bg-green-500", textColor: "text-green-700 dark:text-green-400", label: "High confidence" }
  if (score >= 50) return { color: "bg-yellow-500", textColor: "text-yellow-700 dark:text-yellow-400", label: "Moderate confidence" }
  return { color: "bg-red-500", textColor: "text-red-700 dark:text-red-400", label: "Low confidence" }
}

export default function SkinAnalysisPage() {
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState("")
  const [results, setResults] = useState<any>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [showDisclaimer, setShowDisclaimer] = useState(false)
  const [disclaimerTarget, setDisclaimerTarget] = useState<"upload" | "camera" | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const router = useRouter()

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("token")

      if (!token) {
        router.push("/sign-in")
        return
      }

      try {
        const res = await fetch("http://localhost:8000/verify-token?token=" + token)
        if (!res.ok) {
          localStorage.removeItem("token")
          router.push("/sign-in")
          return
        }
        setIsAuthenticated(true)
      } catch (err) {
        localStorage.removeItem("token")
        router.push("/sign-in")
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router])

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  // Handle video playback when camera becomes active
  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      const timer = setTimeout(() => {
        videoRef.current?.play().catch(err => {
          console.error("Auto-play failed:", err)
        })
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [cameraActive])

  // Disclaimer gate
  const requestUpload = () => {
    setDisclaimerTarget("upload")
    setShowDisclaimer(true)
  }

  const requestCamera = () => {
    setDisclaimerTarget("camera")
    setShowDisclaimer(true)
  }

  const handleDisclaimerAccept = () => {
    setShowDisclaimer(false)
    if (disclaimerTarget === "upload") handleUploadClick()
    else if (disclaimerTarget === "camera") startCamera()
    setDisclaimerTarget(null)
  }

  const handleDisclaimerCancel = () => {
    setShowDisclaimer(false)
    setDisclaimerTarget(null)
  }

  const startCamera = async () => {
    setCameraError(null)
    try {
      const constraints = {
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false,
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream
      setCameraActive(true)
    } catch (err: any) {
      console.error("Camera error:", err)
      setCameraError(
        err.name === "NotAllowedError"
          ? "Camera permission was denied. Please enable it in browser settings."
          : err.name === "NotFoundError"
            ? "No camera device found on this device."
            : `Failed to access camera: ${err.message}`
      )
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setCameraActive(false)
    setCameraError(null)
  }

  const capturePhoto = () => {
    if (!videoRef.current) { setCameraError("Video element not available"); return }
    if (!canvasRef.current) { setCameraError("Canvas element not available"); return }

    try {
      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")

      if (!ctx) { setCameraError("Could not get canvas context"); return }

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      if (canvas.width === 0 || canvas.height === 0) {
        setCameraError("Video stream not ready. Please wait a moment and try again.")
        return
      }

      ctx.drawImage(video, 0, 0)

      canvas.toBlob((blob) => {
        if (blob) {
          const capturedFile = new File([blob], `selfie_${Date.now()}.jpg`, { type: "image/jpeg" })
          setFile(capturedFile)
          setPreview(canvas.toDataURL("image/jpeg"))
          stopCamera()
        } else {
          setCameraError("Failed to capture photo")
        }
      }, "image/jpeg", 0.95)
    } catch (err: any) {
      setCameraError(`Capture error: ${err.message}`)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      setFile(selectedFile)
      const reader = new FileReader()
      reader.onloadend = () => { setPreview(reader.result as string) }
      reader.readAsDataURL(selectedFile)
    }
  }

  const handleUploadClick = () => { fileInputRef.current?.click() }

  const handleRemoveFile = () => {
    setFile(null)
    setPreview(null)
    setMessage("")
    setResults(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleAnalyze = async () => {
    if (!file) return

    setUploading(true)
    setMessage("")
    setResults(null)

    const formData = new FormData()
    formData.append("file", file)

    try {
      const token = localStorage.getItem("token")
      const res = await fetch("http://localhost:8000/analyze?token=" + token, {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) throw new Error(data.detail || "Analysis failed")

      setResults(data)
      // Save last condition for Suggestions page
      localStorage.setItem("lastCondition", data.disease)
      setMessage("Analysis complete! Check results below.")
    } catch (err: any) {
      setMessage(`Error: ${err.message}`)
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <AlertCircle className="h-12 w-12 text-yellow-500" />
        <h1 className="text-2xl font-bold">Sign In Required</h1>
        <p className="text-muted-foreground">Please sign in to use skin analysis</p>
        <Button onClick={() => router.push("/sign-in")}>Go to Sign In</Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Disclaimer Modal */}
      {showDisclaimer && (
        <DisclaimerModal
          onAccept={handleDisclaimerAccept}
          onCancel={handleDisclaimerCancel}
        />
      )}

      <Header />
      <main className="flex-1 py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <h1 className="text-4xl font-bold mb-4">Skin Analysis</h1>
            <p className="text-muted-foreground text-lg">
              Upload a photo or take a selfie to get started with your AI-powered skin analysis
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <Card className="border-2">
              <CardHeader>
                <CardTitle>Start Your Analysis</CardTitle>
                <CardDescription>Choose how you want to upload your photo</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  onChange={handleFileSelect}
                />

                {/* Hidden canvas for capturing camera photos */}
                <canvas ref={canvasRef} className="hidden" />

                {/* Camera Modal */}
                {cameraActive ? (
                  <div className="space-y-4">
                    <div className="relative w-full mx-auto bg-black rounded-lg overflow-hidden border-2 border-gray-300 shadow-lg">
                      <div style={{ position: "relative", width: "100%", paddingBottom: "66.67%" }}>
                        <video
                          ref={videoRef}
                          autoPlay
                          muted
                          playsInline
                          style={{
                            position: "absolute", top: 0, left: 0,
                            width: "100%", height: "100%",
                            display: "block", backgroundColor: "#000"
                          }}
                        />
                      </div>
                    </div>
                    {cameraError && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                        <p className="font-semibold mb-2">Camera Error</p>
                        <p>{cameraError}</p>
                      </div>
                    )}
                    <div className="flex gap-3 justify-center flex-wrap">
                      <Button onClick={capturePhoto} className="flex-1 min-w-[150px]" size="lg">
                        <Camera className="mr-2 h-4 w-4" />Capture Photo
                      </Button>
                      <Button variant="outline" onClick={stopCamera} className="flex-1 min-w-[150px]" size="lg">
                        <X className="mr-2 h-4 w-4" />Cancel
                      </Button>
                    </div>
                  </div>
                ) : !file ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-32 flex-col gap-3 bg-transparent hover:bg-muted/50"
                      onClick={requestUpload}
                    >
                      <Upload className="size-8" />
                      <span>Upload Photo</span>
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-32 flex-col gap-3 bg-transparent hover:bg-muted/50"
                      onClick={requestCamera}
                    >
                      <Camera className="size-8" />
                      <span>Take Selfie</span>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="relative aspect-video w-full max-w-md mx-auto rounded-lg overflow-hidden border bg-muted">
                      {preview && (
                        <img src={preview} alt="Preview" className="object-contain w-full h-full" />
                      )}
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 rounded-full"
                        onClick={handleRemoveFile}
                      >
                        <X className="size-4" />
                      </Button>
                    </div>

                    <div className="flex flex-col items-center gap-4">
                      {message && (
                        <p className={message.includes("Error") ? "text-red-500 font-medium" : "text-green-600 font-medium"}>
                          {message}
                        </p>
                      )}

                      <Button
                        size="lg"
                        onClick={handleAnalyze}
                        disabled={uploading}
                        className="w-full max-w-xs"
                      >
                        {uploading ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Analyzing...</>
                        ) : "Analyze Skin"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Results Display */}
            {results && (() => {
              const confPct = results.confidence
              const confMeta = getConfidenceMeta(confPct)
              const conditionLabel = CONDITION_LABELS[results.disease] || results.disease
              const isLowConf = confPct < 60

              return (
                <Card className="border-2 mt-8">
                  <CardHeader className="border-b">
                    <CardTitle className="text-green-700 dark:text-green-400 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5" /> Analysis Results
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6 space-y-5">
                    {/* Detected Condition */}
                    <div>
                      <p className="text-sm text-muted-foreground">Detected Condition</p>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-400 capitalize mt-1">
                        {conditionLabel}
                      </p>
                    </div>

                    {/* Confidence Score */}
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <div>
                          <p className="text-muted-foreground text-sm">Confidence Score</p>
                          <p className={`text-xs font-medium ${confMeta.textColor}`}>{confMeta.label}</p>
                        </div>
                        <span className={`text-xl font-bold ${confMeta.textColor}`}>{confPct}%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${confMeta.color}`}
                          style={{ width: `${confPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Low confidence notice */}
                    {isLowConf && (
                      <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300 text-sm">
                        <Info className="h-4 w-4 flex-shrink-0 mt-0.5" />
                        <span>
                          <strong>Low confidence result.</strong> Results below 60% may not be reliable. Try a clearer, well-lit photo for better accuracy.
                        </span>
                      </div>
                    )}

                    {/* All Predictions */}
                    <div>
                      <p className="text-sm text-muted-foreground mb-3">All Predictions</p>
                      <div className="space-y-3">
                        {Object.entries(results.all_predictions).map(([condition, score]: any) => {
                          const isPrimary = condition === results.disease
                          const meta = getConfidenceMeta(score)
                          const label = CONDITION_LABELS[condition] || condition
                          return (
                            <div key={condition}>
                              <div className="flex justify-between text-sm mb-1">
                                <span className={`capitalize ${isPrimary ? "font-semibold" : ""}`}>{label}</span>
                                <span className={`font-medium ${isPrimary ? meta.textColor : "text-muted-foreground"}`}>{score}%</span>
                              </div>
                              <div className="h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${isPrimary ? meta.color : "bg-muted-foreground/30"}`}
                                  style={{ width: `${score}%` }}
                                />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button variant="outline" className="flex-1" onClick={handleRemoveFile}>
                        Analyze Another Image
                      </Button>
                      <Button className="flex-1" onClick={() => router.push("/suggestions")}>
                        View Suggestions
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })()}
          </div>
        </div>
      </main>
    </div>
  )
}
