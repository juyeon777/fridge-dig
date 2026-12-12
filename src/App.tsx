import { useEffect, useState } from 'react'
import { onAuthStateChanged, signOut, type User } from 'firebase/auth'
import { auth } from './lib/firebase'
import LoginPage from './pages/LoginPage'
import PantryPage from './pages/PantryPage'

function App() {
  // undefined: 로그인 상태 확인 중, null: 비로그인
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [error, setError] = useState('')

  useEffect(() => onAuthStateChanged(auth, setUser), [])

  if (user === undefined) {
    return (
      <p className="flex flex-col items-center gap-2 p-16 text-center text-slate-500">
        <img src="/food/ice.png" alt="" width={56} height={56} className="float" />
        로그인 상태를 확인하고 있어요…
      </p>
    )
  }
  if (user === null) return <LoginPage />

  async function handleSignOut() {
    setError('')
    try {
      await signOut(auth)
    } catch {
      setError('로그아웃하지 못했습니다. 다시 시도해주세요.')
    }
  }

  return (
    <div className="min-h-screen text-slate-800">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-white/85 px-4 py-3 shadow-sm backdrop-blur">
        <h1 className="flex shrink-0 items-center gap-2 text-lg font-extrabold whitespace-nowrap">
          <img src="/food/ice.png" alt="" width={28} height={28} />
          냉장고 파먹기
        </h1>
        <div className="flex min-w-0 items-center gap-3 text-sm">
          <span className="truncate text-slate-500">{user.displayName ?? user.email}</span>
          <button
            onClick={() => void handleSignOut()}
            className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
          >
            로그아웃
          </button>
        </div>
      </header>
      {error && (
        <p role="alert" className="bg-rose-50 p-3 text-center text-sm text-rose-700">
          {error}
        </p>
      )}
      <PantryPage key={user.uid} uid={user.uid} />
    </div>
  )
}

export default App
