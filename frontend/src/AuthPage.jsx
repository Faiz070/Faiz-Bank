import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react'
import { api, setToken } from './api/client'
import { useSession } from './App'
import {
  AlertBanner,
  BrandLogo,
  FaizLogoMark,
  FaizMetalCard,
  PasswordInput,
  PasswordStrength,
  ThemeToggle,
  accentButton,
  errorText,
  field,
} from './components/ui'

const schema = (mode) =>
  z
    .object({
      email: z.string().email('Enter a valid email address.'),
      password:
        mode === 'register'
          ? z.string().min(12, 'Use at least 12 characters.')
          : z.string().min(1, 'Password is required.'),
      ...(mode === 'register'
        ? {
            confirmPassword: z.string(),
            fullName: z.string().trim().min(2, 'Enter your full name.'),
            dateOfBirth: z.string().min(1, 'Date of birth is required.'),
            mobile: z.string().regex(/^\+?[0-9]{8,15}$/, 'Enter a valid phone number.'),
            address: z.string().trim().min(5, 'Enter your address.'),
            accountType: z.enum(['SAVINGS', 'CURRENT']),
          }
        : {}),
    })
    .refine((x) => mode !== 'register' || x.password === x.confirmPassword, {
      path: ['confirmPassword'],
      message: 'Passwords do not match.',
    })

export default function AuthPage({ mode }) {
  const location = useLocation()
  const [help, setHelp] = useState(() => (window.location.hash.startsWith('#reset=') ? 'reset' : null))
  const [notice, setNotice] = useState(null)
  const [busy, setBusy] = useState(false)
  const { roles, setRoles, theme, toggleTheme } = useSession()
  const navigate = useNavigate()

  const form = useForm({
    resolver: zodResolver(schema(mode)),
    defaultValues: { accountType: 'SAVINGS', email: '', password: '' },
  })
  const watchedPassword = form.watch('password')

  useEffect(() => {
    form.reset({ accountType: 'SAVINGS', email: '', password: '' })
    if (location.state?.registered) {
      const acct = location.state.accountNumber
      setNotice({
        tone: 'success',
        text: acct
          ? `Your Faiz Bank account ${acct} is ready. Sign in to continue.`
          : 'Your Faiz Bank account is ready. Sign in to continue.',
      })
    } else {
      setNotice(null)
    }
  }, [mode, location.state?.registered, location.state?.accountNumber])

  const fieldError = (name) =>
    form.formState.errors[name] && (
      <span className="mt-1 block text-[11.5px] font-medium text-[#b42318] dark:text-[#fca5a5]">
        {form.formState.errors[name].message}
      </span>
    )

  async function submit(data) {
    setBusy(true)
    setNotice(null)
    try {
      if (mode === 'register') {
        const response = await api.post('/auth/register', data)
        navigate('/login', {
          replace: true,
          state: { registered: true, accountNumber: response.data?.accountNumber },
        })
      } else {
        const response = await api.post('/auth/login', data)
        setToken(response.data.accessToken)
        setRoles(response.data.roles)
        navigate(response.data.roles.includes('ROLE_ADMIN') ? '/admin' : '/dashboard', {
          replace: true,
        })
      }
    } catch (e) {
      setNotice({ tone: 'error', text: errorText(e) })
    } finally {
      setBusy(false)
    }
  }

  if (roles?.length && !help) {
    return <Navigate to={roles.includes('ROLE_ADMIN') ? '/admin' : '/dashboard'} replace />
  }

  async function recover(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setNotice(null)
    try {
      if (help === 'forgot') {
        await api.post('/auth/forgot-password', { email: data.email })
        setNotice({
          tone: 'success',
          text: 'If that email is registered, a password reset link has been sent.',
        })
      } else {
        await api.post('/auth/reset-password', {
          token: data.token,
          newPassword: data.newPassword,
        })
        window.history.replaceState(null, '', '/login')
        setNotice({
          tone: 'success',
          text: 'Password updated. Sign in with your new password.',
        })
        setHelp(null)
      }
    } catch (err) {
      setNotice({ tone: 'error', text: errorText(err) })
    } finally {
      setBusy(false)
    }
  }

  const heading = help
    ? help === 'forgot'
      ? 'Reset your password'
      : 'Choose a new password'
    : mode === 'login'
      ? 'Welcome back'
      : 'Open your Faiz Bank account'

  return (
    <main className="grid min-h-screen bg-[#f3f4f2] lg:grid-cols-[0.46fr_0.54fr] dark:bg-[#0b0e0d]">
      {/* Left signature obsidian Faiz Bank panel */}
      <aside className="faiz-architectural-bg hidden flex-col justify-between border-r border-[#1f2a25] p-10 text-[#f4f3ee] lg:flex xl:p-12">
        <Link to="/" aria-label="Faiz Bank home" className="w-fit">
          <BrandLogo dark size={36} subtitle="Digital Banking" />
        </Link>

        <div className="my-8 max-w-md space-y-6">
          <FaizMetalCard
            balance="₹ 1,42,810.00"
            accountNumber="4821904410287731"
            type="PRIVATE"
            status="ACTIVE"
            copyable={false}
            className="scale-[0.97] origin-left"
          />

          <div className="space-y-2.5 pt-2">
            {[
              'Double-entry ledger verified on every transaction',
              'Rotating HttpOnly refresh tokens & rate limiting',
              'Instant CSV & PDF statements with full search',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-[13px] text-[#bfd0c8]">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#d4b577]" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11.5px] text-[#7c8c84]">
          <span>Faiz Bank · Educational Simulation</span>
          <span className="inline-flex items-center gap-1.5 text-[#9fb0a8]">
            <ShieldCheck size={14} className="text-[#d4b577]" /> No real funds
          </span>
        </div>
      </aside>

      {/* Right form column */}
      <section className="flex flex-col px-5 py-5 sm:px-8">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[#5a635e] transition hover:bg-white hover:text-[#0f1714] dark:text-[#929e98] dark:hover:bg-[#161c1a] dark:hover:text-white"
          >
            <ArrowLeft size={15} /> Back to home
          </Link>
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
        </div>

        <div className="flex flex-1 items-center justify-center py-8">
          <motion.div
            key={`${mode}-${help ?? 'main'}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className={`w-full ${mode === 'register' && !help ? 'max-w-lg' : 'max-w-[420px]'}`}
          >
            <div className="mb-5 flex justify-center lg:hidden">
              <BrandLogo size={36} subtitle="Digital Banking" />
            </div>

            <div className="rounded-2xl border border-[#e2e4e0] bg-white p-6 shadow-[0_18px_40px_-24px_rgba(15,23,20,0.14)] sm:p-8 dark:border-[#232b28] dark:bg-[#121715]">
              <div className="mb-6 flex items-center gap-3">
                <FaizLogoMark size={38} className="hidden sm:block" />
                <div>
                  <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#0f1714] dark:text-[#f4f3ee]">
                    {heading}
                  </h2>
                  <p className="mt-0.5 text-[13px] text-[#5a635e] dark:text-[#929e98]">
                    {help
                      ? help === 'forgot'
                        ? 'We’ll send a reset link to your email.'
                        : 'Set a strong password (12+ characters).'
                      : mode === 'login'
                        ? 'Sign in to your Faiz Bank workspace.'
                        : 'Set up your simulated account in seconds.'}
                  </p>
                </div>
              </div>

              {notice && (
                <AlertBanner tone={notice.tone} className="mb-5">
                  {notice.text}
                </AlertBanner>
              )}

              {help ? (
                <form onSubmit={recover} className="space-y-4">
                  {help === 'forgot' ? (
                    <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                      Email
                      <input
                        name="email"
                        type="email"
                        required
                        placeholder="you@faizbank.sim"
                        className={`${field} mt-1.5`}
                        autoComplete="email"
                      />
                    </label>
                  ) : (
                    <>
                      <input
                        name="token"
                        type="hidden"
                        value={window.location.hash.startsWith('#reset=') ? window.location.hash.slice(7) : ''}
                        readOnly
                      />
                      <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                        New password
                        <PasswordInput
                          name="newPassword"
                          minLength={12}
                          required
                          placeholder="At least 12 characters"
                          className="mt-1.5"
                        />
                      </label>
                    </>
                  )}
                  <button disabled={busy} className={`${accentButton} w-full !py-2.5`}>
                    {busy ? 'Please wait…' : help === 'forgot' ? 'Send reset link' : 'Update password'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHelp(null)
                      setNotice(null)
                      window.history.replaceState(null, '', '/login')
                    }}
                    className="w-full py-1 text-[13px] font-medium text-[#5a635e] hover:text-[#0f1714] dark:text-[#929e98] dark:hover:text-white"
                  >
                    Back to sign in
                  </button>
                </form>
              ) : (
                <form onSubmit={form.handleSubmit(submit)} className="space-y-3.5">
                  {mode === 'register' && (
                    <>
                      <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                        Full name
                        <input
                          className={`${field} mt-1.5`}
                          placeholder="Faiz Ahmed"
                          autoComplete="name"
                          {...form.register('fullName')}
                        />
                        {fieldError('fullName')}
                      </label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                          Date of birth
                          <input type="date" className={`${field} mt-1.5`} {...form.register('dateOfBirth')} />
                          {fieldError('dateOfBirth')}
                        </label>
                        <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                          Account type
                          <select className={`${field} mt-1.5`} {...form.register('accountType')}>
                            <option value="SAVINGS">Savings Account</option>
                            <option value="CURRENT">Current Account</option>
                          </select>
                        </label>
                      </div>
                    </>
                  )}

                  <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                    Email
                    <input
                      type="email"
                      placeholder="you@example.com"
                      autoComplete="email"
                      className={`${field} mt-1.5`}
                      {...form.register('email')}
                    />
                    {fieldError('email')}
                  </label>

                  {mode === 'register' && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                        Mobile
                        <input
                          placeholder="+919876543210"
                          autoComplete="tel"
                          className={`${field} mt-1.5`}
                          {...form.register('mobile')}
                        />
                        {fieldError('mobile')}
                      </label>
                      <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                        Address
                        <input
                          placeholder="City, State"
                          autoComplete="street-address"
                          className={`${field} mt-1.5`}
                          {...form.register('address')}
                        />
                        {fieldError('address')}
                      </label>
                    </div>
                  )}

                  <div className={mode === 'register' ? 'grid gap-3 sm:grid-cols-2' : ''}>
                    <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                      Password
                      <PasswordInput
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        placeholder={mode === 'register' ? '12+ characters' : 'Enter password'}
                        className="mt-1.5"
                        {...form.register('password')}
                      />
                      {fieldError('password')}
                    </label>

                    {mode === 'register' && (
                      <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                        Confirm password
                        <PasswordInput
                          autoComplete="new-password"
                          placeholder="Repeat password"
                          className="mt-1.5"
                          {...form.register('confirmPassword')}
                        />
                        {fieldError('confirmPassword')}
                      </label>
                    )}
                  </div>

                  {mode === 'register' && <PasswordStrength value={watchedPassword} />}

                  {mode === 'login' && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setHelp('forgot')
                          setNotice(null)
                        }}
                        className="text-[12.5px] font-semibold text-[#0e6245] hover:underline dark:text-[#3cd09d]"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  <button disabled={busy} className={`${accentButton} mt-1 w-full !py-2.5`}>
                    {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create demo account'}
                    {!busy && <ArrowRight size={15} />}
                  </button>
                </form>
              )}

              {!help && (
                <p className="mt-6 border-t border-[#e2e4e0] pt-5 text-center text-[13px] text-[#5a635e] dark:border-[#232b28] dark:text-[#929e98]">
                  {mode === 'login' ? 'New to Faiz Bank?' : 'Already have an account?'}{' '}
                  <Link
                    className="font-bold text-[#0e6245] hover:underline dark:text-[#3cd09d]"
                    to={mode === 'login' ? '/register' : '/login'}
                  >
                    {mode === 'login' ? 'Open an account' : 'Sign in'}
                  </Link>
                </p>
              )}
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  )
}
