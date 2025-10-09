export default function RegisterPage() {
  if (typeof window !== 'undefined') {
    window.location.replace('/login')
  }
  return null
}
