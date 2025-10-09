import { NextResponse } from 'next/server'
import { v2 as cloudinary } from 'cloudinary'

export const runtime = 'nodejs'
export const maxDuration = 60
export const dynamic = 'force-dynamic'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
})

export async function POST(request) {
  try {
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return NextResponse.json({ error: 'Cloudinary env vars missing' }, { status: 500 })
    }
    const contentType = request.headers.get('content-type') || ''
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      const file = form.get('file')
      if (!file) return NextResponse.json({ error: 'file is required' }, { status: 400 })
      const arrayBuffer = await file.arrayBuffer()
      const buffer = Buffer.from(arrayBuffer)

      const url = await new Promise((resolve, reject) => {
        const upload = cloudinary.uploader.upload_stream({ folder: 'courses', resource_type: 'auto' }, (err, res) => {
          if (err) return reject(err)
          resolve(res?.secure_url)
        })
        upload.end(buffer)
      })
      return NextResponse.json({ url })
    }

    // Fallback: JSON with base64 dataUrl
    const body = await request.json().catch(() => null)
    const dataUrl = body?.dataUrl
    if (!dataUrl) return NextResponse.json({ error: 'file is required' }, { status: 400 })
    const res = await cloudinary.uploader.upload(dataUrl, { folder: 'courses', resource_type: 'auto' })
    return NextResponse.json({ url: res.secure_url })
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Upload failed' }, { status: 500 })
  }
}


