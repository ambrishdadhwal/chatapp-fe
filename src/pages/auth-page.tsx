import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Camera, LoaderCircle, LockKeyhole, MessageCircle, Users, Zap } from 'lucide-react'
import { startTransition, useState } from 'react'
import { socialApi } from '../shared/api/client'
import { useAuthStore } from '../store/auth-store'

type AuthMode = 'login' | 'register'

const features = [
  {
    icon: Users,
    title: 'Build your network',
    desc: 'Connect with friends, follow interests, and grow your community.',
  },
  {
    icon: MessageCircle,
    title: 'Real conversations',
    desc: 'Private messaging and group discussions in one place.',
  },
  {
    icon: Camera,
    title: 'Share moments',
    desc: 'Post photos, reactions, and stories with people you care about.',
  },
]

export function AuthPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((state) => state.setSession)
  const mergeProfile = useAuthStore((state) => state.mergeProfile)
  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')

  const loginMutation = useMutation({
    mutationFn: () => socialApi.login({ email, password }),
    onSuccess: (response) => {
      setSession(response.token)
      mergeProfile({ email })
      startTransition(() => navigate({ to: '/' }))
    },
  })

  const registerMutation = useMutation({
    mutationFn: () => socialApi.register({ email, password, displayName }),
    onSuccess: (response) => {
      setSession(response.token)
      mergeProfile({ email, displayName })
      startTransition(() => navigate({ to: '/' }))
    },
  })

  const activeMutation = mode === 'login' ? loginMutation : registerMutation

  return (
    <div className="min-h-screen px-4 py-5 md:px-6 md:py-8">
      <div className="mx-auto grid max-w-[1320px] gap-5 lg:grid-cols-[1.1fr_0.9fr]">

        {/* Hero panel */}
        <section className="surface relative overflow-hidden p-8 md:p-12">
          <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-br from-violet-300/40 via-indigo-200/30 to-transparent" />

          <div className="relative max-w-xl">
            {/* Brand mark */}
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/30">
                <Zap className="size-6 text-white" />
              </div>
              <span className="font-['Space_Grotesk'] text-2xl font-bold tracking-tight text-violet-950">Sabha</span>
            </div>

            <h1 className="mt-8 font-['Space_Grotesk'] text-5xl font-bold leading-[1.05] tracking-tight text-violet-950 md:text-6xl">
              Your people are{' '}
              <span className="bg-gradient-to-r from-violet-600 to-indigo-600 bg-clip-text text-transparent">
                here.
              </span>
              <br />
              Join them.
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-slate-600">
              Sabha brings your social world together — friends, conversations, photos, and community, all in one place.
            </p>

            <div className="mt-10 space-y-4">
              {features.map((f) => {
                const Icon = f.icon
                return (
                  <div key={f.title} className="flex items-start gap-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-600">
                      <Icon className="size-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{f.title}</div>
                      <p className="mt-0.5 text-sm text-slate-500">{f.desc}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Auth form panel */}
        <section className="surface p-6 md:p-8">
          <div className="flex items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25">
              <LockKeyhole className="size-5" />
            </div>
            <div>
              <div className="section-title">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </div>
              <p className="mt-0.5 text-sm text-slate-500">
                {mode === 'login' ? 'Sign in to continue to Sabha' : 'Join Sabha and meet your community'}
              </p>
            </div>
          </div>

          <div className="mt-6 inline-flex rounded-full border border-slate-200 bg-slate-100 p-1">
            {(['login', 'register'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={
                  mode === item
                    ? 'rounded-full bg-white px-5 py-2 text-sm font-semibold text-violet-700 shadow-sm'
                    : 'rounded-full px-5 py-2 text-sm font-semibold text-slate-500 hover:text-slate-700'
                }
                onClick={() => setMode(item)}
              >
                {item === 'login' ? 'Sign in' : 'Sign up'}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            {mode === 'register' ? (
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Display name</span>
                <input
                  className="input"
                  placeholder="How should we call you?"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </label>
            ) : null}

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Email address</span>
              <input
                className="input"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
              <input
                className="input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <button
              type="button"
              className="btn-primary w-full py-3.5 text-base"
              disabled={!email || !password || (mode === 'register' && !displayName) || activeMutation.isPending}
              onClick={() => activeMutation.mutate()}
            >
              {activeMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Zap className="size-4" />}
              {mode === 'login' ? 'Sign in to Sabha' : 'Create my account'}
            </button>

            {activeMutation.error ? (
              <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {activeMutation.error.message}
              </p>
            ) : null}
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            By continuing you agree to our Terms of Service and Privacy Policy.
          </p>
        </section>
      </div>
    </div>
  )
}
