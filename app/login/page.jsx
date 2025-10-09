'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [showPassword, setShowPassword] = useState(false)
  const [showRegisterPassword, setShowRegisterPassword] = useState(false)
  const [submittingLogin, setSubmittingLogin] = useState(false)
  const [submittingRegister, setSubmittingRegister] = useState(false)

  // signin state
  const [loginForm, setLoginForm] = useState({ email: '', password: '' })
  const [loginError, setLoginError] = useState('')

  // signup state
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', role: 'student' })
  const [registerError, setRegisterError] = useState('')

  const onLoginChange = (e) => setLoginForm({ ...loginForm, [e.target.name]: e.target.value })
  const onRegisterChange = (e) => setRegisterForm({ ...registerForm, [e.target.name]: e.target.value })

  const onLoginSubmit = async (e) => {
    e.preventDefault()
    setLoginError('')
    setSubmittingLogin(true)
    const res = await signIn('credentials', {
      redirect: false,
      email: loginForm.email,
      password: loginForm.password,
    })
    if (res?.ok) {
      window.location.href = '/'
    } else {
      const errMsg = res?.error ? 'Invalid email or password' : 'Login failed'
      setLoginError(errMsg)
      setSubmittingLogin(false)
    }
  }

  const onRegisterSubmit = async (e) => {
    e.preventDefault()
    setRegisterError('')
    setSubmittingRegister(true)
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registerForm),
    })
    if (res.ok) {
      // mimic previous behavior: redirect to /login (same page)
      window.location.href = '/login'
    } else {
      const data = await res.json().catch(() => ({}))
      setRegisterError(data.error || 'Registration failed')
      setSubmittingRegister(false)
    }
  }

  return (
    <main className="min-h-screen w-full bg-gradient-to-br from-white to-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-[0_20px_80px_-20px_rgba(0,0,0,0.2)] ring-1 ring-black/5">
        <div className="px-6 pt-8 pb-6">
          <h1 className="text-center text-2xl font-semibold text-slate-900">Welcome Back</h1>
          <p className="mt-2 text-center text-slate-600">Sign in to your account or create a new one</p>

          <div className="mt-6 grid grid-cols-2 rounded-full bg-slate-100 p-1">
            <button
              onClick={() => setMode('signin')}
              className={`${mode === 'signin' ? 'bg-white shadow-sm' : ''} rounded-full px-4 py-2 text-sm font-medium text-slate-900 transition`}
            >
              Sign In
            </button>
            <button
              onClick={() => setMode('signup')}
              className={`${mode === 'signup' ? 'bg-white shadow-sm' : ''} rounded-full px-4 py-2 text-sm font-medium text-slate-900 transition`}
            >
              Sign Up
            </button>
          </div>

          {mode === 'signin' ? (
            <form className="mt-6 space-y-4" onSubmit={onLoginSubmit}>
              <div>
                <label className="block text-sm font-medium text-slate-800">Email</label>
                <input
                  type="email"
                  name="email"
                  value={loginForm.email}
                  onChange={onLoginChange}
                  placeholder="Enter your email"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-transparent focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-800">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={loginForm.password}
                    onChange={onLoginChange}
                    placeholder="Enter your password"
                    required
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-transparent focus:ring-2 focus:ring-indigo-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3/5 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              {loginError && <p className="text-red-500 text-sm">{loginError}</p>}
              <button
                type="submit"
                disabled={submittingLogin}
                className="mt-2 w-full rounded-lg bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-4 py-2 font-semibold text-white shadow hover:from-indigo-500 hover:to-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {submittingLogin ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={onRegisterSubmit}>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-800">Full Name</label>
                  <span className="text-xs text-slate-500">{registerForm.name.length}/20</span>
                </div>
                <input
                  type="text"
                  name="name"
                  value={registerForm.name}
                  onChange={onRegisterChange}
                  placeholder="Enter your full name"
                  maxLength={20}
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-transparent focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-800">Email</label>
                <input
                  type="email"
                  name="email"
                  value={registerForm.email}
                  onChange={onRegisterChange}
                  placeholder="Enter your email"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-transparent focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-800">Password</label>
                <div className="relative">
                  <input
                    type={showRegisterPassword ? 'text' : 'password'}
                    name="password"
                    value={registerForm.password}
                    onChange={onRegisterChange}
                    placeholder="Create a password"
                    required
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 outline-none focus:border-transparent focus:ring-2 focus:ring-indigo-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                    className="absolute right-3 top-3/5 -translate-y-1/2 text-slate-500 hover:text-slate-700"
                  >
                    {showRegisterPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-slate-800">I am a:</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRegisterForm({ ...registerForm, role: 'student' })}
                    className={`${registerForm.role === 'student' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'} w-full rounded-lg border border-slate-200 px-4 py-2 font-medium shadow-sm`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegisterForm({ ...registerForm, role: 'admin' })}
                    className={`${registerForm.role === 'admin' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'} w-full rounded-lg border border-slate-200 px-4 py-2 font-medium shadow-sm`}
                  >
                    Admin
                  </button>
                </div>
              </div>
              {registerError && <p className="text-red-500 text-sm">{registerError}</p>}
              <button
                type="submit"
                disabled={submittingRegister}
                className="mt-2 w-full rounded-lg bg-gradient-to-r from-indigo-600 to-fuchsia-600 px-4 py-2 font-semibold text-white shadow hover:from-indigo-500 hover:to-fuchsia-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {submittingRegister ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
