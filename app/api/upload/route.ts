import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import crypto from "node:crypto"

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || ""
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || ""
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || ""

function generateSignature(params: Record<string, string>, apiSecret: string): string {
  const sortedKeys = Object.keys(params).sort()
  const signatureString = sortedKeys.map((key) => `${key}=${params[key]}`).join("&")
  return crypto.createHash("sha1").update(signatureString + apiSecret).digest("hex")
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      return NextResponse.json(
        { error: "Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables." },
        { status: 500 }
      )
    }

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Convert file to base64
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const base64File = `data:${file.type};base64,${buffer.toString("base64")}`

    // Signed upload to Cloudinary
    const timestamp = Math.floor(Date.now() / 1000).toString()
    const paramsToSign: Record<string, string> = {
      timestamp,
      folder: "primeboard_announcements",
    }
    const signature = generateSignature(paramsToSign, CLOUDINARY_API_SECRET)

    const cloudinaryFormData = new FormData()
    cloudinaryFormData.append("file", base64File)
    cloudinaryFormData.append("timestamp", timestamp)
    cloudinaryFormData.append("api_key", CLOUDINARY_API_KEY)
    cloudinaryFormData.append("signature", signature)
    cloudinaryFormData.append("folder", "primeboard_announcements")

    const cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: cloudinaryFormData,
      }
    )

    if (!cloudinaryResponse.ok) {
      const errorData = await cloudinaryResponse.json().catch(() => null)
      return NextResponse.json(
        { error: errorData?.error?.message || "Failed to upload to Cloudinary" },
        { status: 500 }
      )
    }

    const cloudinaryData = await cloudinaryResponse.json()

    return NextResponse.json({
      url: cloudinaryData.secure_url,
      publicId: cloudinaryData.public_id,
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status: 500 }
    )
  }
}
