"use client"

import { useState, useRef, useEffect } from "react"
import { QrCode, Camera, Copy, ExternalLink, X } from "lucide-react"
import { toast } from "sonner"
import { useTranslation } from "@/hooks/use-translation"

export default function QRPage() {
  const { t } = useTranslation()
  const [mode, setMode] = useState<"generate" | "scan">("generate")
  const [inputUrl, setInputUrl] = useState("")
  const [qrUrl, setQrUrl] = useState("")
  const [scanning, setScanning] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const generateQR = () => {
    if (!inputUrl.trim()) {
      toast.error(t("qr.urlPlaceholder"))
      return
    }
    const url = inputUrl.startsWith("http")
      ? inputUrl
      : `${window.location.origin}/dashboard/feed/${inputUrl}`
    setQrUrl(
      `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`
    )
  }

  const copyLink = () => {
    const url = inputUrl.startsWith("http")
      ? inputUrl
      : `${window.location.origin}/dashboard/feed/${inputUrl}`
    navigator.clipboard.writeText(url)
    toast.success(t("qr.copyLink"))
  }

  const startScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setScanning(true)
    } catch {
      toast.error(t("common.error"))
    }
  }

  const stopScan = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setScanning(false)
  }

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("qr.title")}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("qr.subtitle")}
        </p>
      </div>

      {/* Mode tabs */}
      <div className="flex gap-1 rounded-lg border border-border bg-muted p-1 w-fit">
        <button
          onClick={() => {
            setMode("generate")
            stopScan()
          }}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            mode === "generate"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("qr.generate")}
        </button>
        <button
          onClick={() => setMode("scan")}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            mode === "scan"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {t("qr.scan")}
        </button>
      </div>

      {mode === "generate" ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                {t("qr.urlLabel")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder={t("qr.urlPlaceholder")}
                  className="flex-1 rounded-lg border border-input bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={generateQR}
                  className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  {t("qr.generate")}
                </button>
              </div>
            </div>

            {qrUrl && (
              <div className="flex flex-col items-center gap-4 pt-4">
                <div className="rounded-xl border border-border bg-background p-4">
                  <img
                    src={qrUrl}
                    alt="Generated QR Code"
                    className="h-[200px] w-[200px]"
                    crossOrigin="anonymous"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={copyLink}
                    className="flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                  >
                    <Copy className="h-4 w-4" />
                    {t("qr.copyLink")}
                  </button>
                  <a
                    href={qrUrl}
                    download="qrcode.png"
                    className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t("qr.download")}
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-col items-center gap-4">
            {scanning ? (
              <div className="relative w-full max-w-sm">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full rounded-lg"
                />
                <button
                  onClick={stopScan}
                  className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 text-foreground hover:bg-background"
                >
                  <X className="h-4 w-4" />
                </button>
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  {t("qr.cameraHint")}
                </p>
              </div>
            ) : (
              <>
                <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-muted">
                  <Camera className="h-12 w-12 text-muted-foreground/40" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {t("qr.scanTitle")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("qr.scanHint")}
                  </p>
                </div>
                <button
                  onClick={startScan}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  <QrCode className="h-4 w-4" />
                  {t("qr.startScanner")}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
