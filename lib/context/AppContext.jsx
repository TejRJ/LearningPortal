"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const AppContext = createContext(null)

const readLS = (key, fallback) => {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch (_) { return fallback }
}

const writeLS = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch (_) {}
}

export function AppProvider({ children }) {
  const [user, setUserState] = useState(() => readLS('app_user', null))
  const [courses, setCourses] = useState(() => readLS('app_courses', []))
  const [enrollments, setEnrollments] = useState(() => readLS('app_enrollments', []))
  const [hydrated, setHydrated] = useState(() => !!readLS('app_hydrated', false))
  const [userId, setUserId] = useState(() => readLS('app_user_id', null))
  // in-memory caches (not persisted) for per-course detail and progress
  const [courseCache, setCourseCache] = useState({}) // id -> course detail
  const [progressCache, setProgressCache] = useState({}) // courseId -> enrollment/progress
  const loadingRef = useRef(false)

  // Helper to update user and handle account switch
  const setUser = useCallback((u) => {
    const incomingId = u?.id || u?._id || null
    const storedId = readLS('app_user_id', null)
    if (incomingId && storedId && storedId !== incomingId) {
      // different user: reset caches
      setCourses([])
      setEnrollments([])
      setHydrated(false)
      setCourseCache({})
      setProgressCache({})
      writeLS('app_courses', [])
      writeLS('app_enrollments', [])
      writeLS('app_hydrated', false)
    }
    setUserState(u)
    writeLS('app_user', u)
    writeLS('app_user_id', incomingId)
  }, [])

  // Sync user from next-auth session on mount and handle user switches
  useEffect(() => {
    async function sync() {
      try {
        const res = await fetch('/api/auth/session')
        const data = res.ok ? await res.json() : null
        const u = data?.user || null
        setUser(u)
        setUserId(u?.id || u?._id || null)
        if (u && !hydrated && !loadingRef.current) hydrate()
      } catch (_) {}
    }
    sync()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const hydrate = useCallback(async () => {
    if (loadingRef.current || hydrated || !user) return
    loadingRef.current = true
    try {
      const [enrRes, courseRes] = await Promise.all([
        fetch('/api/enrollments?mine=true'),
        fetch('/api/courses')
      ])
      const [enr, crs] = await Promise.all([
        enrRes.ok ? enrRes.json().catch(() => ({ items: [] })) : { items: [] },
        courseRes.ok ? courseRes.json().catch(() => ({ items: [] })) : { items: [] }
      ])
      setEnrollments(enr.items || [])
      setCourses(crs.items || [])
      writeLS('app_enrollments', enr.items || [])
      writeLS('app_courses', crs.items || [])
      setHydrated(true)
      writeLS('app_hydrated', true)
    } finally {
      loadingRef.current = false
    }
  }, [hydrated, user])

  const fetchCourseOnce = useCallback(async (id) => {
    if (!id) return null
    if (courseCache[id]) return courseCache[id]
    const res = await fetch(`/api/courses?id=${id}`)
    const data = res.ok ? await res.json() : null
    if (data) setCourseCache((m) => ({ ...m, [id]: data }))
    return data
  }, [courseCache])

  const fetchProgressOnce = useCallback(async (courseId) => {
    if (!user || !courseId) return null
    if (progressCache[courseId]) return progressCache[courseId]
    const res = await fetch(`/api/enrollments/progress?courseId=${courseId}`)
    const data = res.ok ? await res.json() : null
    if (data) setProgressCache((m) => ({ ...m, [courseId]: data }))
    return data
  }, [progressCache, user])

  const clear = useCallback(() => {
    setUser(null)
    setCourses([])
    setEnrollments([])
    setHydrated(false)
    setCourseCache({})
    setProgressCache({})
    ;['app_user','app_courses','app_enrollments','app_hydrated'].forEach((k) => {
      try { localStorage.removeItem(k) } catch (_) {}
    })
  }, [])

  const value = useMemo(() => ({
    user, courses, enrollments, hydrated,
    setUser, setCourses, setEnrollments,
    hydrate, clear,
    fetchCourseOnce, fetchProgressOnce
  }), [user, courses, enrollments, hydrated, hydrate, clear, fetchCourseOnce, fetchProgressOnce])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  return useContext(AppContext)
}


