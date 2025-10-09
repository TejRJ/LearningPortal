import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/db/connection'
import Enrollment from '@/lib/models/Enrollment'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'

export const runtime = 'nodejs'

export async function GET(request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  
  await connectToDatabase()
  const { searchParams } = new URL(request.url)
  const courseId = searchParams.get('courseId')
  
  if (!courseId) {
    return NextResponse.json({ error: 'courseId is required' }, { status: 400 })
  }

  try {
    // Count enrollments for the specific course
    const count = await Enrollment.countDocuments({ courseId })
    return NextResponse.json({ count })
  } catch (error) {
    console.error('Error counting enrollments:', error)
    return NextResponse.json({ error: 'Failed to count enrollments' }, { status: 500 })
  }
}
