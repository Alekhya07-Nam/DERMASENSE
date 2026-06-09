"use client"

import { useState, useEffect } from "react"
import { Header } from "@/components/header"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sun, Droplets, Wind, MapPin, Loader2, AlertCircle, Thermometer, Eye, Cloud } from "lucide-react"

type EnvData = {
  uv: number | null
  uvLabel: string
  humidity: number | null
  aqi: number | null
  aqiLabel: string
  temperature: number | null
  windspeed: number | null
  city: string | null
}

function uvLabel(uv: number): string {
  if (uv <= 2) return "Low"
  if (uv <= 5) return "Moderate"
  if (uv <= 7) return "High"
  if (uv <= 10) return "Very High"
  return "Extreme"
}

function aqiLabel(aqi: number): string {
  if (aqi <= 50) return "Good"
  if (aqi <= 100) return "Moderate"
  if (aqi <= 150) return "Unhealthy for Sensitive"
  if (aqi <= 200) return "Unhealthy"
  if (aqi <= 300) return "Very Unhealthy"
  return "Hazardous"
}

function uvColor(uv: number): string {
  if (uv <= 2) return "text-green-600 dark:text-green-400"
  if (uv <= 5) return "text-yellow-600 dark:text-yellow-400"
  if (uv <= 7) return "text-orange-600 dark:text-orange-400"
  return "text-red-600 dark:text-red-400"
}

function aqiColor(aqi: number): string {
  if (aqi <= 50) return "text-green-600 dark:text-green-400"
  if (aqi <= 100) return "text-yellow-600 dark:text-yellow-400"
  if (aqi <= 150) return "text-orange-600 dark:text-orange-400"
  return "text-red-600 dark:text-red-400"
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
    )
    const data = await res.json()
    return data.address?.city || data.address?.town || data.address?.village || data.address?.state || "Your Location"
  } catch {
    return "Your Location"
  }
}

async function fetchEnvironmentData(lat: number, lon: number): Promise<EnvData> {
  // Open-Meteo: weather + hourly UV + humidity
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,windspeed_10m,uv_index&hourly=uv_index&forecast_days=1&timezone=auto`

  // Open-Meteo Air Quality API
  const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi&timezone=auto`

  const [weatherRes, aqiRes, city] = await Promise.all([
    fetch(weatherUrl),
    fetch(aqiUrl),
    reverseGeocode(lat, lon)
  ])

  const weather = await weatherRes.json()
  const aqiData = await aqiRes.json()

  const uv = weather.current?.uv_index ?? null
  const humidity = weather.current?.relative_humidity_2m ?? null
  const temperature = weather.current?.temperature_2m ?? null
  const windspeed = weather.current?.windspeed_10m ?? null
  const aqi = aqiData.current?.us_aqi ?? null

  return {
    uv,
    uvLabel: uv !== null ? uvLabel(uv) : "—",
    humidity,
    aqi,
    aqiLabel: aqi !== null ? aqiLabel(aqi) : "—",
    temperature,
    windspeed,
    city,
  }
}

export default function EnvironmentPage() {
  const [envData, setEnvData] = useState<EnvData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.")
      setLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const data = await fetchEnvironmentData(position.coords.latitude, position.coords.longitude)
          setEnvData(data)
        } catch (e) {
          setError("Failed to fetch environmental data. Please try again.")
        } finally {
          setLoading(false)
        }
      },
      (err) => {
        setError(
          err.code === 1
            ? "Location permission denied. Please allow location access to view live data."
            : "Unable to retrieve your location. Please try again."
        )
        setLoading(false)
      },
      { timeout: 10000 }
    )
  }, [])

  const skinTip = envData
    ? envData.uv !== null && envData.uv >= 6
      ? "☀️ High UV today — wear SPF 50+ and reapply every 2 hours."
      : envData.aqi !== null && envData.aqi > 100
        ? "🌫️ Poor air quality can trigger skin inflammation — keep skin cleansed."
        : envData.humidity !== null && envData.humidity < 35
          ? "💧 Low humidity — your skin may feel drier than usual. Moisturise more."
          : "✅ Environmental conditions today are generally skin-friendly!"
    : null

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center mb-10">
            <h1 className="text-4xl font-bold mb-3">Environmental Monitoring</h1>
            <p className="text-muted-foreground text-lg">
              Real-time environmental factors affecting your skin health
            </p>
            {envData?.city && (
              <div className="inline-flex items-center gap-1.5 mt-3 text-sm text-muted-foreground bg-muted px-3 py-1.5 rounded-full">
                <MapPin className="h-3.5 w-3.5" />
                {envData.city}
              </div>
            )}
          </div>

          {loading && (
            <div className="flex flex-col items-center gap-3 py-20">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
              <p className="text-muted-foreground text-sm">Fetching live data for your location…</p>
            </div>
          )}

          {error && (
            <div className="max-w-lg mx-auto">
              <div className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20 text-center">
                <AlertCircle className="h-8 w-8 text-yellow-600" />
                <p className="text-sm text-yellow-800 dark:text-yellow-300">{error}</p>
              </div>
            </div>
          )}

          {envData && (
            <>
              {/* Skin tip banner */}
              {skinTip && (
                <div className="max-w-4xl mx-auto mb-6 p-4 rounded-xl border bg-primary/5 border-primary/20 text-sm text-center font-medium">
                  {skinTip}
                </div>
              )}

              <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {/* UV Index */}
                <Card className="border-2">
                  <CardHeader>
                    <div className="mb-3 inline-flex items-center justify-center size-12 rounded-2xl bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600">
                      <Sun className="size-6" />
                    </div>
                    <CardTitle>UV Index</CardTitle>
                    <CardDescription>Current UV exposure level</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-4xl font-bold ${uvColor(envData.uv ?? 0)}`}>
                      {envData.uv !== null ? envData.uv.toFixed(1) : "—"}
                    </div>
                    <p className={`text-sm font-medium mt-1 ${uvColor(envData.uv ?? 0)}`}>{envData.uvLabel}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {(envData.uv ?? 0) >= 3 ? "Sunscreen recommended" : "Low risk today"}
                    </p>
                  </CardContent>
                </Card>

                {/* Humidity */}
                <Card className="border-2">
                  <CardHeader>
                    <div className="mb-3 inline-flex items-center justify-center size-12 rounded-2xl bg-blue-100 dark:bg-blue-900/30 text-blue-600">
                      <Droplets className="size-6" />
                    </div>
                    <CardTitle>Humidity</CardTitle>
                    <CardDescription>Relative humidity level</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-blue-600 dark:text-blue-400">
                      {envData.humidity !== null ? `${envData.humidity}%` : "—"}
                    </div>
                    <p className="text-sm font-medium mt-1 text-blue-600 dark:text-blue-400">
                      {envData.humidity !== null
                        ? envData.humidity < 35 ? "Low – moisturise more"
                          : envData.humidity < 65 ? "Comfortable"
                            : "High – skin may feel oily"
                        : "—"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">Optimal range: 40–60%</p>
                  </CardContent>
                </Card>

                {/* Air Quality */}
                <Card className="border-2">
                  <CardHeader>
                    <div className="mb-3 inline-flex items-center justify-center size-12 rounded-2xl bg-green-100 dark:bg-green-900/30 text-green-600">
                      <Wind className="size-6" />
                    </div>
                    <CardTitle>Air Quality</CardTitle>
                    <CardDescription>US AQI (Air Quality Index)</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-4xl font-bold ${aqiColor(envData.aqi ?? 0)}`}>
                      {envData.aqi !== null ? envData.aqi : "—"}
                    </div>
                    <p className={`text-sm font-medium mt-1 ${aqiColor(envData.aqi ?? 0)}`}>{envData.aqiLabel}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {(envData.aqi ?? 0) > 100 ? "May cause skin irritation" : "Low pollution risk"}
                    </p>
                  </CardContent>
                </Card>

                {/* Temperature */}
                <Card className="border-2">
                  <CardHeader>
                    <div className="mb-3 inline-flex items-center justify-center size-12 rounded-2xl bg-orange-100 dark:bg-orange-900/30 text-orange-600">
                      <Thermometer className="size-6" />
                    </div>
                    <CardTitle>Temperature</CardTitle>
                    <CardDescription>Current outdoor temperature</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-orange-600 dark:text-orange-400">
                      {envData.temperature !== null ? `${envData.temperature.toFixed(1)}°C` : "—"}
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 text-xs">
                      {(envData.temperature ?? 0) > 32 ? "Heat can cause sweat & breakouts — cleanse regularly" : "Temperature is moderate — good for skin"}
                    </p>
                  </CardContent>
                </Card>

                {/* Wind Speed */}
                <Card className="border-2">
                  <CardHeader>
                    <div className="mb-3 inline-flex items-center justify-center size-12 rounded-2xl bg-sky-100 dark:bg-sky-900/30 text-sky-600">
                      <Cloud className="size-6" />
                    </div>
                    <CardTitle>Wind Speed</CardTitle>
                    <CardDescription>Current wind speed</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-4xl font-bold text-sky-600 dark:text-sky-400">
                      {envData.windspeed !== null ? `${envData.windspeed}` : "—"}
                      <span className="text-lg font-normal ml-1">km/h</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      {(envData.windspeed ?? 0) > 30 ? "High wind may dry your skin" : "Gentle breeze"}
                    </p>
                  </CardContent>
                </Card>

                {/* Skin Impact Summary */}
                <Card className="border-2 bg-primary/5 border-primary/20">
                  <CardHeader>
                    <div className="mb-3 inline-flex items-center justify-center size-12 rounded-2xl bg-primary/20 text-primary">
                      <Eye className="size-6" />
                    </div>
                    <CardTitle>Skin Impact</CardTitle>
                    <CardDescription>Today's skin care priority</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1.5 text-xs text-foreground/80">
                      {(envData.uv ?? 0) >= 3 && <p>• Apply SPF {(envData.uv ?? 0) >= 6 ? "50+" : "30+"} before going out</p>}
                      {(envData.humidity ?? 50) < 40 && <p>• Use a humidifier or extra moisturiser</p>}
                      {(envData.humidity ?? 50) > 70 && <p>• Blot oily areas, avoid heavy products</p>}
                      {(envData.aqi ?? 0) > 100 && <p>• Cleanse face after outdoor exposure</p>}
                      {(envData.temperature ?? 25) > 32 && <p>• Keep skin cool, avoid pore-clogging products</p>}
                      {(envData.uv ?? 0) < 3 && (envData.humidity ?? 50) >= 40 && (envData.humidity ?? 50) <= 70 && (envData.aqi ?? 0) <= 100 && <p>✅ Great conditions for your skin today!</p>}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <p className="text-xs text-center text-muted-foreground mt-8">
                Data from Open-Meteo & Nominatim (free, open APIs). Updates on page refresh.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
