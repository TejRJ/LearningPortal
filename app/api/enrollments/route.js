import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'
import { connectToDatabase } from '@/lib/db/connection'
import Enrollment from '@/lib/models/Enrollment'
import Course from '@/lib/models/Course'
import User from '@/lib/models/User'

export const runtime = 'nodejs'

export async function GET(request) {
  await connectToDatabase()
  const session = await getServerSession(authOptions)
  const { searchParams } = new URL(request.url)
  const mine = searchParams.get('mine')
  const courseId = searchParams.get('courseId')

  if (mine && session?.user?.id) {
    const enrollments = await Enrollment.find({ userId: session.user.id })
      .populate('courseId')
      .lean()
    return NextResponse.json({ items: enrollments })
  }

  if (courseId) {
    // Only admins can view enrollments for a course
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const enrollments = await Enrollment.find({ courseId })
      .populate('userId')
      .lean()
    return NextResponse.json({ items: enrollments })
  }

  // Default: if admin, list all; if student, list own
  if (session?.user?.role === 'admin') {
    const items = await Enrollment.find().populate('userId').populate('courseId').lean()
    // Aggregate enrollments per course for charts
    const perCourse = await Enrollment.aggregate([
      { $group: { _id: '$courseId', count: { $sum: 1 } } },
      { $lookup: { from: 'courses', localField: '_id', foreignField: '_id', as: 'course' } },
      { $unwind: '$course' },
      { $project: { _id: 0, courseId: '$course._id', title: '$course.title', count: 1 } },
      { $sort: { count: -1 } }
    ])
    return NextResponse.json({ items, perCourse })
  }
  if (session?.user?.id) {
    const items = await Enrollment.find({ userId: session.user.id }).populate('courseId').lean()
    return NextResponse.json({ items })
  }
  return NextResponse.json({ items: [] })
}

export async function POST(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'student') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await connectToDatabase()
  const body = await request.json()
  const { courseId } = body || {}
  if (!courseId) return NextResponse.json({ error: 'courseId is required' }, { status: 400 })

  // Ensure course exists
  const course = await Course.findById(courseId)
  if (!course) return NextResponse.json({ error: 'Course not found' }, { status: 404 })

  const enrollment = await Enrollment.findOneAndUpdate(
    { userId: session.user.id, courseId },
    { $setOnInsert: { userId: session.user.id, courseId } },
    { upsert: true, new: true }
  )
  return NextResponse.json(enrollment, { status: 201 })
}

export async function DELETE(request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  if (!courseId) return NextResponse.json({ error: 'courseId is required' }, { status: 400 })

  // Students can remove their own enrollment; admins can remove any
  const filter = session.user?.role === 'admin' ? { courseId } : { userId: session.user.id, courseId }
  const deleted = await Enrollment.findOneAndDelete(filter)
  if (!deleted) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ ok: true })
}


