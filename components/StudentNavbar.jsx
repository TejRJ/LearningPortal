'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { useState } from 'react'

export default function StudentNavbar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [signingOut, setSigningOut] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isHome = pathname === '/' || pathname === ''
  const isMy = pathname?.startsWith('/my-courses')

  return (
    <>
      {/* Top Navbar */}
      <nav className="w-full border-b border-slate-200 bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          {/* Left: Logo + Name */}
          <Link href="/" className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 p-[2px]">
              <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-white/10 text-white">
                {/* graduation cap icon */}
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                  <path d="M6 12v5c3 3 9 3 12 0v-5"/>
                </svg>
              </div>
            </div>
            <div className="leading-tight">
              <div className="text-base font-semibold text-slate-900">EduPortal</div>
              <div className="text-xs text-slate-500">Learn • Teach • Grow</div>
            </div>
          </Link>

          {/* Center: Tabs (hidden when drawer open) */}
          {!drawerOpen && (
          <div className="hidden sm:block">
            <div className="flex gap-2 rounded-xl p-1">
              <Link
                href="/"
                className={`${isHome ? 'bg-black text-white' : 'bg-slate-100 text-slate-900'} rounded-lg px-4 py-1.5 text-sm font-semibold transition`}
              >
                Dashboard
              </Link>
              <Link
                href="/my-courses"
                className={`${isMy ? 'bg-black text-white' : 'bg-slate-100 text-slate-900'} rounded-lg px-4 py-1.5 text-sm font-semibold transition`}
              >
                My Courses
              </Link>
            </div>
          </div>
          )}

          {/* Right: User chip + logout + mobile menu */}
          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white flex items-center justify-center">
                {/* user icon */}
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                  <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5Z" />
                </svg>
              </div>
              <div className="leading-tight">
                <div className="text-sm font-bold text-slate-900">{session?.user?.name || 'User'}</div>
                <div className="text-xs text-slate-500">Student</div>
              </div>
            </div>
            <button
              aria-label="Sign out"
              onClick={async () => { setSigningOut(true); await signOut({ callbackUrl: '/login' }) }}
              disabled={signingOut}
              className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none disabled:opacity-70 whitespace-nowrap w-36 justify-center"
            >
              {/* logout icon */}
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                <path d="M10 3h8a2 2 0 0 1 2 2v4h-2V5h-8v14h8v-4h2v4a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 6 6 3-6 3v-2H8v-2h7V9Z" />
              </svg>
              <span className="hidden xs:inline sm:inline">{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>

            {/* Hamburger for mobile */}
            <button
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="sm:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-300 bg-white text-slate-800 shadow-sm"
            >
              {/* 3 lines icon */}
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
                <path d="M3 6h18v2H3zM3 11h18v2H3zM3 16h18v2H3z" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Backdrop & Drawer with slide animation */}
      <div
        className={`fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-sm transition-opacity duration-300 ${drawerOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'}`}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className={`fixed right-0 top-0 z-50 h-full w-72 bg-white shadow-xl ring-1 ring-black/5 transform transition-transform duration-300 ease-out ${drawerOpen ? 'translate-x-0' : 'translate-x-full'} ${drawerOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        <div className="flex items-center justify-between px-4 h-14 border-b">
          <div className="text-sm font-semibold text-slate-900">Menu</div>
          <button
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-300 bg-white text-slate-800 shadow-sm"
          >
            {/* X icon */}
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path d="M18.3 5.71 12 12l6.3 6.29-1.41 1.42L10.59 13.41 4.29 19.71 2.88 18.3 9.17 12 2.88 5.71 4.29 4.29 10.59 10.59 16.89 4.29z" />
            </svg>
          </button>
        </div>
        <div className="p-4 space-y-3">
          {/* Profile (mobile) */}
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-600 text-white flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
                <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4.418 0-8 2.239-8 5v1h16v-1c0-2.761-3.582-5-8-5Z" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="text-sm font-medium text-slate-900">{session?.user?.name || 'User'}</div>
              <div className="text-xs text-slate-500">Student</div>
            </div>
          </div>

          <Link
            href="/"
            onClick={() => setDrawerOpen(false)}
            className={`block rounded-lg px-4 py-3 text-sm font-medium ${isHome ? 'bg-black text-white' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}
          >
            Dashboard
          </Link>
          <Link
            href="/my-courses"
            onClick={() => setDrawerOpen(false)}
            className={`block rounded-lg px-4 py-3 text-sm font-medium ${isMy ? 'bg-black text-white' : 'bg-slate-100 text-slate-900 hover:bg-slate-200'}`}
          >
            My Courses
          </Link>
          <button
            onClick={async () => { setSigningOut(true); await signOut({ callbackUrl: '/login' }) }}
            disabled={signingOut}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-70"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path d="M10 3h8a2 2 0 0 1 2 2v4h-2V5h-8v14h8v-4h2v4a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 6 6 3-6 3v-2H8v-2h7V9Z" />
            </svg>
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </aside>

    </>
  )
}