import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db/connection'
import User from '@/lib/models/User'

export const runtime = 'nodejs'

export async function POST(request) {
  try {
    await connectToDatabase()
    const body = await request.json()
    const { name, email, password, role } = body || {}
    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }
    const roleValue = role === 'admin' ? 'admin' : 'student'
    const exists = await User.findOne({ email })
    if (exists) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 })
    }
    const user = await User.create({ name, email, password, role: roleValue })
    return NextResponse.json({ id: user._id, name: user.name, email: user.email, role: user.role }, { status: 201 })
  } catch (err) {
    console.error('User create error:', err)
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}


