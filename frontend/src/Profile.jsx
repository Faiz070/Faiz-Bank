import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ShieldCheck } from 'lucide-react'
import { api } from './api/client'
import { useSession, useToast } from './App'
import {
  AlertBanner,
  CopyButton,
  PageTitle,
  PasswordInput,
  PasswordStrength,
  Skeleton,
  StatusBadge,
  accentButton,
  button,
  errorText,
  field,
  formatAccountNumber,
  initialsOf,
  panel,
} from './components/ui'

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter at least 2 characters.'),
  mobile: z.string().regex(/^\+?[0-9]{8,15}$/, 'Enter a valid mobile number.'),
  address: z.string().trim().min(5, 'Enter your address.'),
})

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(12, 'Use at least 12 characters.'),
})

export default function Profile() {
  const cache = useQueryClient()
  const { logout } = useSession()
  const notify = useToast()

  const profile = useQuery({
    queryKey: ['profile'],
    queryFn: async () => (await api.get('/customers/profile')).data,
  })

  const edit = useForm({ resolver: zodResolver(profileSchema) })
  useEffect(() => {
    if (profile.data) {
      edit.reset({
        fullName: profile.data.fullName,
        mobile: profile.data.mobile,
        address: profile.data.address,
      })
    }
  }, [profile.data?.version])

  const update = useMutation({
    mutationFn: (body) => api.put('/customers/profile', body),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ['profile'] })
      notify('Profile updated.', 'success')
    },
    onError: (e) => notify(errorText(e), 'error'),
  })

  const change = useForm({ resolver: zodResolver(passwordSchema) })
  const newPasswordValue = change.watch('newPassword')

  const password = useMutation({
    mutationFn: (body) => api.patch('/customers/password', body),
    onSuccess: () => {
      notify('Password updated. Sign in again.', 'success')
      logout()
    },
    onError: (e) => notify(errorText(e), 'error'),
  })

  if (profile.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-24" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    )
  }

  if (profile.error) return <AlertBanner tone="error">{errorText(profile.error)}</AlertBanner>
  const p = profile.data

  return (
    <div className="space-y-5">
      <PageTitle
        title="Profile"
        subtitle="Manage your Faiz Bank contact details, accounts, and password security."
      />

      <section className="faiz-architectural-bg flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#23302b] p-6 text-[#f4f3ee] shadow-lg">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-[#c8a96a]/50 bg-[#16211d] font-display text-lg font-bold text-[#d4b577]">
            {initialsOf(p.fullName)}
          </span>
          <div>
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-white">
              {p.fullName}
            </h2>
            <p className="mt-0.5 font-mono text-[12px] text-[#9fb0a8]">
              {p.email} · DOB {p.dateOfBirth}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a96a]/40 bg-[#c8a96a]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#e2c68a]">
          <ShieldCheck size={14} /> {p.accounts.length} linked {p.accounts.length === 1 ? 'account' : 'accounts'}
        </span>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <section className={`${panel} lg:col-span-7`}>
          <div className="border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
            <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
              Personal details
            </h2>
          </div>
          <form
            className="space-y-4 p-5"
            onSubmit={edit.handleSubmit((d) => update.mutate({ ...d, version: p.version }))}
          >
            {[
              ['fullName', 'Full name', 'text'],
              ['mobile', 'Mobile number', 'tel'],
              ['address', 'Residential address', 'text'],
            ].map(([name, label, type]) => (
              <label
                key={name}
                className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]"
              >
                {label}
                <input type={type} className={`${field} mt-1.5`} {...edit.register(name)} />
                {edit.formState.errors[name] && (
                  <small className="mt-1 block text-[11.5px] text-[#b42318] dark:text-[#fca5a5]">
                    {edit.formState.errors[name].message}
                  </small>
                )}
              </label>
            ))}

            {update.isError && <AlertBanner tone="error">{errorText(update.error)}</AlertBanner>}
            {update.isSuccess && <AlertBanner tone="success">Profile saved.</AlertBanner>}

            <button className={accentButton} disabled={update.isPending}>
              {update.isPending ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </section>

        <div className="space-y-5 lg:col-span-5">
          <section className={panel}>
            <div className="border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
              <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                Linked accounts
              </h2>
            </div>
            <div className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
              {p.accounts.map((a) => (
                <div key={a.accountNumber} className="flex items-center justify-between px-5 py-3.5">
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-[13px] font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                        {formatAccountNumber(a.accountNumber)}
                      </span>
                      <CopyButton value={a.accountNumber} label="Copy account number" iconSize={12} />
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[#6c7570] dark:text-[#86938c]">
                      {a.type} · opened {new Date(a.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <StatusBadge status={a.status} dot />
                </div>
              ))}
            </div>
          </section>

          <section className={panel}>
            <div className="border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
              <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                Password security
              </h2>
              <p className="text-[12px] text-[#6c7570] dark:text-[#86938c]">
                All active sessions sign out after update.
              </p>
            </div>
            <form
              className="space-y-3.5 p-5"
              onSubmit={change.handleSubmit((d) => password.mutate(d))}
            >
              <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                Current password
                <PasswordInput
                  autoComplete="current-password"
                  className="mt-1.5"
                  {...change.register('currentPassword')}
                />
              </label>
              <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
                New password
                <PasswordInput
                  autoComplete="new-password"
                  className="mt-1.5"
                  {...change.register('newPassword')}
                />
                {change.formState.errors.newPassword && (
                  <small className="mt-1 block text-[11.5px] text-[#b42318] dark:text-[#fca5a5]">
                    {change.formState.errors.newPassword.message}
                  </small>
                )}
              </label>
              <PasswordStrength value={newPasswordValue} />
              {password.isError && <AlertBanner tone="error">{errorText(password.error)}</AlertBanner>}
              <button className={button} disabled={password.isPending}>
                {password.isPending ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  )
}
