import Admin from '@/components/Admin'
import Student from '@/components/Student'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/authOptions'
import { redirect } from 'next/navigation'

export default async function Home() {
  const session = await getServerSession(authOptions)
  if (!session) {
    redirect('/login')
  }
  const role = session.user?.role

  return (
    <main>
      {role === 'admin' && <Admin />}
      {role === 'student' && <Student />}
    </main>
  )
}
