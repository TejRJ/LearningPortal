import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'
import { connectToDatabase } from '@/lib/db/connection'
import Enrollment from '@/lib/models/Enrollment'

export const runtime = 'nodejs'

export async function GET(request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  if (!courseId) return NextResponse.json({ error: 'courseId is required' }, { status: 400 })
  const enrollment = await Enrollment.findOne({ userId: session.user.id, courseId }).lean()
  return NextResponse.json(enrollment || {})
}

export async function POST(request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectToDatabase()
  const body = await request.json()
  const { courseId, lessonId, completed } = body || {}
  if (!courseId || !lessonId) return NextResponse.json({ error: 'courseId and lessonId required' }, { status: 400 })
  const enrollment = await Enrollment.findOneAndUpdate(
    { userId: session.user.id, courseId },
    {
      $setOnInsert: { userId: session.user.id, courseId },
      $set: { 'progress.$[p].completed': !!completed, 'progress.$[p].completedAt': completed ? new Date() : null },
      $setOnInsertProgress: { lessonId, completed: !!completed, completedAt: completed ? new Date() : null }
    },
    {
      upsert: true,
      new: true,
      arrayFilters: [{ 'p.lessonId': lessonId }]
    }
  )

  // If lesson progress entry did not exist, push it
  const has = (enrollment.progress || []).some((p) => String(p.lessonId) === String(lessonId))
  if (!has) {
    enrollment.progress.push({ lessonId, completed: !!completed, completedAt: completed ? new Date() : null })
    await enrollment.save()
  }
  return NextResponse.json(enrollment)
}


