'use client'

import { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react'
import { useSession } from 'next-auth/react'

// Initial state
const initialState = {
  courses: [],
  enrollments: [],
  enrolledIds: new Set(),
  currentPage: 1,
  hasMoreCourses: true,
  totalCourses: 0,
  isLoadingCourses: true, // Start with loading state
  isLoadingEnrollments: true, // Start with loading state
  isLoadingMore: false,
  lastFetchParams: null, // Store last fetch parameters to avoid duplicate calls
  coursesCache: new Map(), // Cache for different filter combinations
  enrollmentsCache: null, // Cache for enrollments (user-specific)
  
  // My Courses page data
  myCoursesData: [],
  isLoadingMyCourses: true,
  myCoursesCache: null,
  
  // Course Detail page data
  courseDetailCache: new Map(), // Cache for individual course details
  
  // Enrollment count and progress data
  enrollmentCounts: new Map(), // Cache for enrollment counts by courseId
  enrollmentProgress: new Map(), // Cache for enrollment progress by courseId
  isLoadingEnrollmentCount: false,
  isLoadingEnrollmentProgress: false,
  
  // Admin-specific data
  adminCourses: [], // All courses for admin (no pagination)
  adminEnrollments: [], // All enrollments for admin
  adminPerCourseData: [], // Per course enrollment data for charts
  isLoadingAdminCourses: true,
  isLoadingAdminEnrollments: true,
  isLoadingAdminPerCourse: true,
}

// Action types
const ActionTypes = {
  SET_LOADING_COURSES: 'SET_LOADING_COURSES',
  SET_LOADING_ENROLLMENTS: 'SET_LOADING_ENROLLMENTS',
  SET_LOADING_MORE: 'SET_LOADING_MORE',
  SET_COURSES: 'SET_COURSES',
  SET_ENROLLMENTS: 'SET_ENROLLMENTS',
  SET_ENROLLED_IDS: 'SET_ENROLLED_IDS',
  ADD_MORE_COURSES: 'ADD_MORE_COURSES',
  SET_PAGINATION: 'SET_PAGINATION',
  SET_LAST_FETCH_PARAMS: 'SET_LAST_FETCH_PARAMS',
  CLEAR_DATA: 'CLEAR_DATA',
  UPDATE_COURSE_IN_CACHE: 'UPDATE_COURSE_IN_CACHE',
  
  // My Courses actions
  SET_LOADING_MY_COURSES: 'SET_LOADING_MY_COURSES',
  SET_MY_COURSES: 'SET_MY_COURSES',
  
  // Course Detail actions
  SET_COURSE_DETAIL: 'SET_COURSE_DETAIL',
  
  // Enrollment count and progress actions
  SET_LOADING_ENROLLMENT_COUNT: 'SET_LOADING_ENROLLMENT_COUNT',
  SET_LOADING_ENROLLMENT_PROGRESS: 'SET_LOADING_ENROLLMENT_PROGRESS',
  SET_ENROLLMENT_COUNT: 'SET_ENROLLMENT_COUNT',
  SET_ENROLLMENT_PROGRESS: 'SET_ENROLLMENT_PROGRESS',
  
  // Admin-specific actions
  SET_LOADING_ADMIN_COURSES: 'SET_LOADING_ADMIN_COURSES',
  SET_LOADING_ADMIN_ENROLLMENTS: 'SET_LOADING_ADMIN_ENROLLMENTS',
  SET_LOADING_ADMIN_PER_COURSE: 'SET_LOADING_ADMIN_PER_COURSE',
  SET_ADMIN_COURSES: 'SET_ADMIN_COURSES',
  SET_ADMIN_ENROLLMENTS: 'SET_ADMIN_ENROLLMENTS',
  SET_ADMIN_PER_COURSE: 'SET_ADMIN_PER_COURSE',
}

// Reducer function
function userDataReducer(state, action) {
  switch (action.type) {
    case ActionTypes.SET_LOADING_COURSES:
      return { ...state, isLoadingCourses: action.payload }
    
    case ActionTypes.SET_LOADING_ENROLLMENTS:
      return { ...state, isLoadingEnrollments: action.payload }
    
    case ActionTypes.SET_LOADING_MORE:
      return { ...state, isLoadingMore: action.payload }
    
    case ActionTypes.SET_COURSES:
      return {
        ...state,
        courses: action.payload.courses,
        currentPage: action.payload.page || 1,
        hasMoreCourses: action.payload.hasMore,
        totalCourses: action.payload.total || 0,
        isLoadingCourses: false,
        isLoadingMore: false,
        lastFetchParams: null, // Reset fetch params when setting new courses
      }
    
    case ActionTypes.ADD_MORE_COURSES:
      return {
        ...state,
        courses: [...state.courses, ...action.payload.courses],
        currentPage: action.payload.page,
        hasMoreCourses: action.payload.hasMore,
        isLoadingMore: false,
      }
    
    case ActionTypes.SET_ENROLLMENTS:
      const enrollments = action.payload
      const enrolledIds = new Set(enrollments.map((e) => String(e.courseId?._id || e.courseId)))
      return {
        ...state,
        enrollments,
        enrolledIds,
        isLoadingEnrollments: false,
        enrollmentsCache: {
          data: enrollments,
          timestamp: Date.now(),
        }, // Cache enrollments with timestamp
      }
    
    case ActionTypes.SET_ENROLLED_IDS:
      return { ...state, enrolledIds: action.payload }
    
    case ActionTypes.SET_PAGINATION:
      return {
        ...state,
        currentPage: action.payload.page,
        hasMoreCourses: action.payload.hasMore,
        totalCourses: action.payload.total,
      }
    
    case ActionTypes.SET_LAST_FETCH_PARAMS:
      return { ...state, lastFetchParams: action.payload }
    
    case ActionTypes.CLEAR_DATA:
      return {
        ...initialState,
        coursesCache: new Map(),
        enrollmentsCache: null,
        isLoadingCourses: true, // Reset to loading state
        isLoadingEnrollments: true, // Reset to loading state
      }
    
    case ActionTypes.UPDATE_COURSE_IN_CACHE:
      const { courseId, updates } = action.payload
      const updatedCourses = state.courses.map(course => 
        course._id === courseId ? { ...course, ...updates } : course
      )
      return { ...state, courses: updatedCourses }
    
    case ActionTypes.SET_LOADING_MY_COURSES:
      return { ...state, isLoadingMyCourses: action.payload }
    
    case ActionTypes.SET_MY_COURSES:
      return {
        ...state,
        myCoursesData: action.payload,
        isLoadingMyCourses: false,
        myCoursesCache: {
          data: action.payload,
          timestamp: Date.now(),
        },
      }
    
    case ActionTypes.SET_COURSE_DETAIL:
      const { courseId: detailCourseId, courseData } = action.payload
      const newCourseDetailCache = new Map(state.courseDetailCache)
      newCourseDetailCache.set(detailCourseId, {
        data: courseData,
        timestamp: Date.now(),
      })
      return { ...state, courseDetailCache: newCourseDetailCache }
    
    case ActionTypes.SET_LOADING_ENROLLMENT_COUNT:
      return { ...state, isLoadingEnrollmentCount: action.payload }
    
    case ActionTypes.SET_LOADING_ENROLLMENT_PROGRESS:
      return { ...state, isLoadingEnrollmentProgress: action.payload }
    
    case ActionTypes.SET_ENROLLMENT_COUNT:
      const { courseId: countCourseId, count } = action.payload
      const newEnrollmentCounts = new Map(state.enrollmentCounts)
      newEnrollmentCounts.set(countCourseId, {
        count,
        timestamp: Date.now(),
      })
      return { 
        ...state, 
        enrollmentCounts: newEnrollmentCounts,
        isLoadingEnrollmentCount: false,
      }
    
    case ActionTypes.SET_ENROLLMENT_PROGRESS:
      const { courseId: progressCourseId, progress } = action.payload
      const newEnrollmentProgress = new Map(state.enrollmentProgress)
      newEnrollmentProgress.set(progressCourseId, {
        data: progress,
        timestamp: Date.now(),
      })
      return { 
        ...state, 
        enrollmentProgress: newEnrollmentProgress,
        isLoadingEnrollmentProgress: false,
      }
    
    case ActionTypes.SET_LOADING_ADMIN_COURSES:
      return { ...state, isLoadingAdminCourses: action.payload }
    
    case ActionTypes.SET_LOADING_ADMIN_ENROLLMENTS:
      return { ...state, isLoadingAdminEnrollments: action.payload }
    
    case ActionTypes.SET_LOADING_ADMIN_PER_COURSE:
      return { ...state, isLoadingAdminPerCourse: action.payload }
    
    case ActionTypes.SET_ADMIN_COURSES:
      return { ...state, adminCourses: action.payload, isLoadingAdminCourses: false }
    
    case ActionTypes.SET_ADMIN_ENROLLMENTS:
      return { ...state, adminEnrollments: action.payload, isLoadingAdminEnrollments: false }
    
    case ActionTypes.SET_ADMIN_PER_COURSE:
      return { ...state, adminPerCourseData: action.payload, isLoadingAdminPerCourse: false }
    
    default:
      return state
  }
}

// Create context
const UserDataContext = createContext()

// Provider component
export function UserDataProvider({ children }) {
  const [state, dispatch] = useReducer(userDataReducer, initialState)
  const { data: session, status } = useSession()
  const enrollmentsCacheRef = useRef(null)
  const myCoursesCacheRef = useRef(null)
  const enrollmentCountsCacheRef = useRef(new Map())
  const enrollmentProgressCacheRef = useRef(new Map())
  const adminCoursesCacheRef = useRef(null)
  const adminEnrollmentsCacheRef = useRef(null)
  const adminPerCourseCacheRef = useRef(null)

  // Clear data when user logs out
  useEffect(() => {
    if (status === 'unauthenticated') {
      enrollmentsCacheRef.current = null
      myCoursesCacheRef.current = null
      enrollmentCountsCacheRef.current.clear()
      enrollmentProgressCacheRef.current.clear()
      adminCoursesCacheRef.current = null
      adminEnrollmentsCacheRef.current = null
      adminPerCourseCacheRef.current = null
      dispatch({ type: ActionTypes.CLEAR_DATA })
    }
  }, [status])

  // Helper function to generate cache key
  const getCacheKey = (search, category, difficulty, page) => {
    return `${search || ''}-${category || ''}-${difficulty || ''}-${page || 1}`
  }

  // Helper function to check if we have cached data
  const getCachedCourses = (search, category, difficulty, page) => {
    const cacheKey = getCacheKey(search, category, difficulty, page)
    return state.coursesCache.get(cacheKey)
  }

  // Helper function to cache courses data
  const cacheCourses = (search, category, difficulty, page, data) => {
    const cacheKey = getCacheKey(search, category, difficulty, page)
    state.coursesCache.set(cacheKey, {
      courses: data.courses,
      total: data.total,
      hasMore: data.hasMore,
      timestamp: Date.now(),
    })
  }

  // Helper function to check if cache is still valid (5 minutes)
  const isCacheValid = (cachedData) => {
    if (!cachedData) return false
    const fiveMinutes = 5 * 60 * 1000
    return Date.now() - cachedData.timestamp < fiveMinutes
  }

  // Load initial courses - show stored courses first, then load more if needed
  const loadInitialCourses = useCallback(async (search = '', category = 'All Categories', difficulty = 'All Levels') => {
    // First, check if we have any cached courses for this search/filter combination
    let allCachedCourses = []
    let total = 0
    let maxPage = 0
    
    // Collect all cached courses for this search/filter combination
    for (let p = 1; p <= 10; p++) { // Check up to 10 pages
      const pageData = getCachedCourses(search, category, difficulty, p)
      if (pageData && isCacheValid(pageData)) {
        allCachedCourses = [...allCachedCourses, ...pageData.courses]
        total = pageData.total
        maxPage = p
      } else {
        break
      }
    }
    
    // If we have cached courses, show them immediately
    if (allCachedCourses.length > 0) {
      const hasMore = allCachedCourses.length < total
      dispatch({
        type: ActionTypes.SET_COURSES,
        payload: {
          courses: allCachedCourses,
          page: maxPage,
          hasMore,
          total,
        },
      })
      
      // If we don't have more courses and we have less than 3, try to load more
      if (!hasMore && allCachedCourses.length < 3) {
        await loadCourses(search, category, difficulty, maxPage + 1, false)
      }
    } else {
      // No cached courses, load initial 3
      await loadCourses(search, category, difficulty, 1, false)
    }
  }, [])

  // Load courses with caching
  const loadCourses = useCallback(async (search = '', category = 'All Categories', difficulty = 'All Levels', page = 1, append = false) => {
    // Check if we have valid cached data
    const cachedData = getCachedCourses(search, category, difficulty, page)
    if (cachedData && isCacheValid(cachedData)) {
      // For non-append operations, collect all cached courses up to current page
      if (!append) {
        let allCachedCourses = []
        let total = cachedData.total
        
        // Collect all cached courses for this search/filter combination up to current page
        for (let p = 1; p <= page; p++) {
          const pageData = getCachedCourses(search, category, difficulty, p)
          if (pageData && isCacheValid(pageData)) {
            allCachedCourses = [...allCachedCourses, ...pageData.courses]
          }
        }
        
        // Calculate hasMore based on total courses loaded vs total available
        const hasMore = allCachedCourses.length < total
        
        dispatch({
          type: ActionTypes.SET_COURSES,
          payload: {
            courses: allCachedCourses,
            page,
            hasMore,
            total,
          },
        })
      } else {
        // For append operations, use the cached data as is
        const hasMore = cachedData.courses.length === 3 && (page * 3) < cachedData.total
        
        dispatch({
          type: ActionTypes.ADD_MORE_COURSES,
          payload: {
            courses: cachedData.courses,
            page,
            hasMore,
          },
        })
      }
      return
    }

    // Check if we're already loading the same data
    const currentParams = { search, category, difficulty, page, append }
    if (state.lastFetchParams && 
        JSON.stringify(state.lastFetchParams) === JSON.stringify(currentParams)) {
      return
    }

    dispatch({ type: ActionTypes.SET_LAST_FETCH_PARAMS, payload: currentParams })

    if (!append) {
      dispatch({ type: ActionTypes.SET_LOADING_COURSES, payload: true })
    } else {
      dispatch({ type: ActionTypes.SET_LOADING_MORE, payload: true })
    }

    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '3',
        search: search,
        category: category === 'All Categories' ? '' : category,
        difficulty: difficulty === 'All Levels' ? '' : difficulty,
      })

      const res = await fetch(`/api/courses?${params}`)
      const data = await res.json().catch(() => ({}))

      const courses = data.items || []
      const total = data.total || 0
      const hasMore = courses.length === 3 && (page * 3) < total

      // Cache the data
      cacheCourses(search, category, difficulty, page, {
        courses,
        total,
        hasMore,
      })

      if (append) {
        dispatch({
          type: ActionTypes.ADD_MORE_COURSES,
          payload: {
            courses,
            page,
            hasMore,
          },
        })
      } else {
        // For non-append operations, collect all cached courses up to current page
        let allCachedCourses = [...courses]
        
        // Collect all previously cached courses for this search/filter combination
        for (let p = 1; p < page; p++) {
          const pageData = getCachedCourses(search, category, difficulty, p)
          if (pageData && isCacheValid(pageData)) {
            allCachedCourses = [...pageData.courses, ...allCachedCourses]
          }
        }
        
        // Calculate hasMore based on total courses loaded vs total available
        const hasMore = allCachedCourses.length < total
        
        dispatch({
          type: ActionTypes.SET_COURSES,
          payload: {
            courses: allCachedCourses,
            page,
            hasMore,
            total,
          },
        })
      }
    } catch (error) {
      console.error('Failed to load courses:', error)
      if (!append) {
        dispatch({
          type: ActionTypes.SET_COURSES,
          payload: {
            courses: [],
            page: 1,
            hasMore: false,
            total: 0,
          },
        })
      }
    }
  }, [state.coursesCache, state.lastFetchParams])

  // Load enrollments with caching
  const loadEnrollments = useCallback(async () => {
    // Check if we have valid cached enrollments
    if (enrollmentsCacheRef.current && isCacheValid(enrollmentsCacheRef.current)) {
      dispatch({
        type: ActionTypes.SET_ENROLLMENTS,
        payload: enrollmentsCacheRef.current.data,
      })
      return
    }

    dispatch({ type: ActionTypes.SET_LOADING_ENROLLMENTS, payload: true })

    try {
      const res = await fetch('/api/enrollments?mine=true')
      const data = await res.json().catch(() => ({}))
      const enrollments = data.items || []
      
      // Cache the enrollments data
      enrollmentsCacheRef.current = {
        data: enrollments,
        timestamp: Date.now(),
      }
      
      dispatch({
        type: ActionTypes.SET_ENROLLMENTS,
        payload: enrollments,
      })
    } catch (error) {
      console.error('Failed to load enrollments:', error)
      dispatch({
        type: ActionTypes.SET_ENROLLMENTS,
        payload: [],
      })
    }
  }, [])

  // Update enrollment status (enroll/unenroll)
  const updateEnrollment = useCallback((courseId, action) => {
    let updatedEnrollments = [...state.enrollments]
    
    if (action === 'enroll') {
      // Add new enrollment to enrollments array
      const newEnrollment = { courseId, progress: [] }
      updatedEnrollments = [...state.enrollments, newEnrollment]
    } else if (action === 'unenroll') {
      // Remove enrollment from enrollments array
      updatedEnrollments = state.enrollments.filter(
        e => String(e.courseId?._id || e.courseId) !== String(courseId)
      )
    }
    
    dispatch({
      type: ActionTypes.SET_ENROLLMENTS,
      payload: updatedEnrollments,
    })
  }, [state.enrollments])

  // Update course data in cache
  const updateCourse = (courseId, updates) => {
    dispatch({
      type: ActionTypes.UPDATE_COURSE_IN_CACHE,
      payload: { courseId, updates },
    })
  }

  // Clear cache for specific filter combination
  const clearCache = (search, category, difficulty) => {
    const cacheKey = getCacheKey(search, category, difficulty, 1)
    state.coursesCache.delete(cacheKey)
  }

  // Load My Courses with caching
  const loadMyCourses = useCallback(async () => {
    // Check if we have valid cached my courses data
    if (myCoursesCacheRef.current && isCacheValid(myCoursesCacheRef.current)) {
      dispatch({
        type: ActionTypes.SET_MY_COURSES,
        payload: myCoursesCacheRef.current.data,
      })
      return
    }

    dispatch({ type: ActionTypes.SET_LOADING_MY_COURSES, payload: true })

    try {
      const res = await fetch('/api/enrollments?mine=true')
      if (res.ok) {
        const data = await res.json()
        const items = data.items || []
        
        // Fetch course details for each enrollment to get proper lesson counts
        const itemsWithCourses = await Promise.all(
          items.map(async (item) => {
            if (item.courseId?._id) {
              try {
                const courseRes = await fetch(`/api/courses?id=${item.courseId._id}`)
                if (courseRes.ok) {
                  const courseData = await courseRes.json()
                  return {
                    ...item,
                    courseId: {
                      ...item.courseId,
                      lessonsCount: courseData.lessonsCount,
                      lessons: courseData.lessons
                    }
                  }
                }
              } catch (error) {
                console.error('Error fetching course details:', error)
              }
            }
            return item
          })
        )
        
        // Cache the data
        myCoursesCacheRef.current = {
          data: itemsWithCourses,
          timestamp: Date.now(),
        }
        
        dispatch({
          type: ActionTypes.SET_MY_COURSES,
          payload: itemsWithCourses,
        })
      }
    } catch (error) {
      console.error('Failed to load my courses:', error)
      dispatch({
        type: ActionTypes.SET_MY_COURSES,
        payload: [],
      })
    }
  }, [])

  // Load Course Detail with caching
  const loadCourseDetail = useCallback(async (courseId) => {
    // Check if we have valid cached course detail
    const cachedData = state.courseDetailCache.get(courseId)
    if (cachedData && isCacheValid(cachedData)) {
      return cachedData.data
    }

    try {
      const res = await fetch(`/api/courses?id=${courseId}`)
      if (res.ok) {
        const courseData = await res.json()
        
        // Cache the data
        dispatch({
          type: ActionTypes.SET_COURSE_DETAIL,
          payload: { courseId, courseData },
        })
        
        return courseData
      }
    } catch (error) {
      console.error('Failed to load course detail:', error)
    }
    
    return null
  }, [state.courseDetailCache])

  // Load enrollment count with caching
  const loadEnrollmentCount = useCallback(async (courseId) => {
    // Check if we have valid cached enrollment count
    const cachedData = enrollmentCountsCacheRef.current.get(courseId)
    if (cachedData && isCacheValid(cachedData)) {
      return cachedData.count
    }

    dispatch({ type: ActionTypes.SET_LOADING_ENROLLMENT_COUNT, payload: true })

    try {
      const res = await fetch(`/api/enrollments/count?courseId=${courseId}`)
      if (res.ok) {
        const data = await res.json()
        const count = data.count || 0
        
        // Cache the data
        enrollmentCountsCacheRef.current.set(courseId, {
          count,
          timestamp: Date.now(),
        })
        
        dispatch({
          type: ActionTypes.SET_ENROLLMENT_COUNT,
          payload: { courseId, count },
        })
        
        return count
      }
    } catch (error) {
      console.error('Failed to load enrollment count:', error)
    }
    
    return 0
  }, [])

  // Load enrollment progress with caching
  const loadEnrollmentProgress = useCallback(async (courseId) => {
    // Check if we have valid cached enrollment progress
    const cachedData = enrollmentProgressCacheRef.current.get(courseId)
    if (cachedData && isCacheValid(cachedData)) {
      return cachedData.data
    }

    dispatch({ type: ActionTypes.SET_LOADING_ENROLLMENT_PROGRESS, payload: true })

    try {
      const res = await fetch(`/api/enrollments/progress?courseId=${courseId}`)
      if (res.ok) {
        const progress = await res.json()
        
        // Cache the data
        enrollmentProgressCacheRef.current.set(courseId, {
          data: progress,
          timestamp: Date.now(),
        })
        
        dispatch({
          type: ActionTypes.SET_ENROLLMENT_PROGRESS,
          payload: { courseId, progress },
        })
        
        return progress
      }
    } catch (error) {
      console.error('Failed to load enrollment progress:', error)
    }
    
    return null
  }, [])

  // Load admin courses (all courses without pagination)
  const loadAdminCourses = useCallback(async () => {
    // Check if we have valid cached admin courses
    if (adminCoursesCacheRef.current && isCacheValid(adminCoursesCacheRef.current)) {
      dispatch({
        type: ActionTypes.SET_ADMIN_COURSES,
        payload: adminCoursesCacheRef.current.data,
      })
      return adminCoursesCacheRef.current.data
    }

    dispatch({ type: ActionTypes.SET_LOADING_ADMIN_COURSES, payload: true })

    try {
      const res = await fetch('/api/courses')
      if (res.ok) {
        const data = await res.json()
        const courses = data.items || []
        
        // Cache the data
        adminCoursesCacheRef.current = {
          data: courses,
          timestamp: Date.now(),
        }
        
        dispatch({
          type: ActionTypes.SET_ADMIN_COURSES,
          payload: courses,
        })
        
        return courses
      }
    } catch (error) {
      console.error('Failed to load admin courses:', error)
    }
    
    return []
  }, [])

  // Load admin enrollments (all enrollments)
  const loadAdminEnrollments = useCallback(async () => {
    // Check if we have valid cached admin enrollments
    if (adminEnrollmentsCacheRef.current && isCacheValid(adminEnrollmentsCacheRef.current)) {
      dispatch({
        type: ActionTypes.SET_ADMIN_ENROLLMENTS,
        payload: adminEnrollmentsCacheRef.current.data,
      })
      return adminEnrollmentsCacheRef.current.data
    }

    dispatch({ type: ActionTypes.SET_LOADING_ADMIN_ENROLLMENTS, payload: true })

    try {
      const res = await fetch('/api/enrollments')
      if (res.ok) {
        const data = await res.json()
        const enrollments = data.items || []
        
        // Cache the data
        adminEnrollmentsCacheRef.current = {
          data: enrollments,
          timestamp: Date.now(),
        }
        
        dispatch({
          type: ActionTypes.SET_ADMIN_ENROLLMENTS,
          payload: enrollments,
        })
        
        return enrollments
      }
    } catch (error) {
      console.error('Failed to load admin enrollments:', error)
    }
    
    return []
  }, [])

  // Load admin per course data for charts
  const loadAdminPerCourseData = useCallback(async () => {
    // Check if we have valid cached per course data
    if (adminPerCourseCacheRef.current && isCacheValid(adminPerCourseCacheRef.current)) {
      dispatch({
        type: ActionTypes.SET_ADMIN_PER_COURSE,
        payload: adminPerCourseCacheRef.current.data,
      })
      return adminPerCourseCacheRef.current.data
    }

    dispatch({ type: ActionTypes.SET_LOADING_ADMIN_PER_COURSE, payload: true })

    try {
      const res = await fetch('/api/enrollments')
      if (res.ok) {
        const data = await res.json()
        const perCourseData = data.perCourse || []
        
        // Cache the data
        adminPerCourseCacheRef.current = {
          data: perCourseData,
          timestamp: Date.now(),
        }
        
        dispatch({
          type: ActionTypes.SET_ADMIN_PER_COURSE,
          payload: perCourseData,
        })
        
        return perCourseData
      }
    } catch (error) {
      console.error('Failed to load admin per course data:', error)
    }
    
    return []
  }, [])

  // Clear all cache
  const clearAllCache = () => {
    state.coursesCache.clear()
    state.courseDetailCache.clear()
    enrollmentsCacheRef.current = null
    myCoursesCacheRef.current = null
    enrollmentCountsCacheRef.current.clear()
    enrollmentProgressCacheRef.current.clear()
    adminCoursesCacheRef.current = null
    adminEnrollmentsCacheRef.current = null
    adminPerCourseCacheRef.current = null
    dispatch({ type: ActionTypes.CLEAR_DATA })
  }

  const value = {
    // State
    ...state,
    
    // Actions
    loadInitialCourses,
    loadCourses,
    loadEnrollments,
    updateEnrollment,
    updateCourse,
    clearCache,
    clearAllCache,
    loadMyCourses,
    loadCourseDetail,
    loadEnrollmentCount,
    loadEnrollmentProgress,
    loadAdminCourses,
    loadAdminEnrollments,
    loadAdminPerCourseData,
    
    // Helpers
    isAuthenticated: status === 'authenticated',
    isLoading: status === 'loading',
  }

  return (
    <UserDataContext.Provider value={value}>
      {children}
    </UserDataContext.Provider>
  )
}

// Custom hook to use the context
export function useUserData() {
  const context = useContext(UserDataContext)
  if (!context) {
    throw new Error('useUserData must be used within a UserDataProvider')
  }
  return context
}

export default UserDataContext
