import Credentials from 'next-auth/providers/credentials'
import { compare } from 'bcryptjs'
import { connectToDatabase } from '@/lib/db/connection'
import User from '@/lib/models/User'

export const authOptions = {
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/login'
  },
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        await connectToDatabase()
        const user = await User.findOne({ email: credentials.email })
        if (!user) return null
        const ok = await compare(credentials.password, user.password)
        if (!ok) return null
        return { id: user._id.toString(), name: user.name, email: user.email, role: user.role }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.name = user.name
        token.email = user.email
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user = session.user || {}
        session.user.id = token.id
        session.user.role = token.role
        session.user.name = token.name
        session.user.email = token.email
      }
      return session
    }
  },
  // Provide a sensible default in development to avoid empty session responses
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret-change-in-prod'
}


