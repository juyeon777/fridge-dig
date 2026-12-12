import { useState, type FormEvent } from 'react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth'
import { FirebaseError } from 'firebase/app'
import { auth } from '../lib/firebase'

const ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': '이메일 또는 비밀번호가 올바르지 않습니다.',
  'auth/user-not-found': '이메일 또는 비밀번호가 올바르지 않습니다.',
  'auth/wrong-password': '이메일 또는 비밀번호가 올바르지 않습니다.',
  'auth/invalid-email': '이메일 형식이 올바르지 않습니다.',
  'auth/email-already-in-use': '이미 가입된 이메일입니다.',
  'auth/weak-password': '비밀번호는 6자 이상이어야 합니다.',
  'auth/too-many-requests': '시도가 너무 많습니다. 잠시 후 다시 시도해주세요.',
  'auth/network-request-failed': '네트워크 연결을 확인해주세요.',
  'auth/operation-not-allowed': '아직 사용할 수 없는 로그인 방식입니다.',
  'auth/unauthorized-domain': '이 주소에서는 Google 로그인을 사용할 수 없습니다.',
  'auth/popup-blocked': '팝업이 차단되었습니다. 팝업을 허용해주세요.',
}

function toMessage(error: unknown) {
  if (error instanceof FirebaseError) {
    return ERROR_MESSAGES[error.code] ?? '로그인에 실패했습니다. 다시 시도해주세요.'
  }
  return '로그인에 실패했습니다. 다시 시도해주세요.'
}

const CANCELLED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request']

const inputClass =
  'rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200'

function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function run(action: () => Promise<unknown>) {
    setError('')
    setPending(true)
    try {
      await action()
    } catch (e) {
      if (!(e instanceof FirebaseError && CANCELLED.includes(e.code))) setError(toMessage(e))
    } finally {
      setPending(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!email.trim()) return setError('이메일을 입력해주세요.')
    if (!password) return setError('비밀번호를 입력해주세요.')
    if (isSignUp && password.length < 6) return setError('비밀번호는 6자 이상이어야 합니다.')
    void run(() =>
      isSignUp
        ? createUserWithEmailAndPassword(auth, email.trim(), password)
        : signInWithEmailAndPassword(auth, email.trim(), password),
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-sky-100 to-slate-100 p-4 text-slate-800">
      <section className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <div className="flex items-end justify-center gap-2" aria-hidden>
            {['glass_of_milk', 'carrot', 'ice', 'red_apple', 'fish'].map((icon, i) => (
              <img
                key={icon}
                src={`/food/${icon}.png`}
                alt=""
                width={icon === 'ice' ? 64 : 40}
                height={icon === 'ice' ? 64 : 40}
                className="float drop-shadow-md"
                style={{ animationDelay: `${i * 0.35}s` }}
              />
            ))}
          </div>
          <h1 className="mt-2 text-2xl font-bold">냉장고 파먹기</h1>
          <p className="mt-1 text-sm text-slate-500">버리기 전에, 먼저 꺼내 먹자</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <input
            className={inputClass}
            type="email"
            aria-label="이메일"
            placeholder="이메일"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className={inputClass}
            type="password"
            aria-label="비밀번호"
            placeholder="비밀번호 (6자 이상)"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            disabled={pending}
            className="rounded-xl bg-sky-600 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            {pending ? '처리 중…' : isSignUp ? '회원가입' : '로그인'}
          </button>
        </form>

        <button
          type="button"
          disabled={pending}
          onClick={() => void run(() => signInWithPopup(auth, new GoogleAuthProvider()))}
          className="mt-3 w-full rounded-xl border border-slate-300 py-3 font-semibold hover:bg-slate-50 disabled:opacity-50"
        >
          Google로 계속하기
        </button>
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp)
            setError('')
          }}
          className="mt-4 w-full text-sm text-slate-500 underline"
        >
          {isSignUp ? '이미 계정이 있어요 · 로그인' : '처음이에요 · 회원가입'}
        </button>
      </section>
    </main>
  )
}

export default LoginPage
