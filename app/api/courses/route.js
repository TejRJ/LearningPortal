import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db/connection'
import Course from '@/lib/models/Course'
import Lesson from '@/lib/models/Lesson'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'

export const runtime = 'nodejs'

export async function GET(request) {
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  const search = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const difficulty = searchParams.get('difficulty') || ''
  const page = parseInt(searchParams.get('page') || '1', 10)
  const limit = Math.min(parseInt(searchParams.get('limit') || '10', 10), 50)
  const skip = (page - 1) * limit

  if (id) {
    const course = await Course.findById(id).populate('lessons').lean()
    if (!course) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(course)
  }

  const filter = {}
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ]
  }
  if (category) filter.category = category
  if (difficulty) filter.difficulty = difficulty

  const [items, total] = await Promise.all([
    Course.aggregate([
      { $match: filter },
      { $sort: { createdAt: -1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: 'lessons',
          let: { cid: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$courseId', '$$cid'] } } },
            { $count: 'count' }
          ],
          as: '_lc'
        }
      },
      { $addFields: { lessonsCount: { $ifNull: [ { $arrayElemAt: ['$_lc.count', 0] }, 0 ] } } },
      { $project: { _lc: 0 } }
    ]),
    Course.countDocuments(filter)
  ])

  return NextResponse.json({ items, total, page, pages: Math.ceil(total / limit) })
}

export async function POST(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    await connectToDatabase()
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }
    const { title, description, category, difficulty, imageUrl } = body || {}
    if (!title || !description || !difficulty) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    }
    const course = await Course.create({ title, description, category, difficulty, imageUrl })
    return NextResponse.json(course, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 })
  }
}

export async function DELETE(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  const course = await Course.findById(id)
  if (!course) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  await Lesson.deleteMany({ courseId: id })
  await course.deleteOne()
  return NextResponse.json({ ok: true })
}

export async function PATCH(request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user?.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  await connectToDatabase()
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }
  const { id, title, description, category, difficulty, imageUrl } = body || {}
  if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 })
  const update = {}
  if (title !== undefined) update.title = title
  if (description !== undefined) update.description = description
  if (category !== undefined) update.category = category
  if (difficulty !== undefined) update.difficulty = difficulty
  if (imageUrl !== undefined) update.imageUrl = imageUrl
  const updated = await Course.findByIdAndUpdate(id, update, { new: true })
  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(updated)
}


