import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Undo2,
  Users,
  Wallet,
} from 'lucide-react'
import { api } from './api/client'
import { useSession, useToast } from './App'
import {
  AlertBanner,
  CopyButton,
  Empty,
  PageTitle,
  Pagination,
  ReasonModal,
  Skeleton,
  StatCard,
  StatusBadge,
  TxIcon,
  accentButton,
  button,
  errorText,
  field,
  formatAccountNumber,
  initialsOf,
  money,
  panel,
  relativeTime,
  secondary,
  stamp,
} from './components/ui'

function AdminChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="rounded-xl border border-[#d6d9d4] bg-white px-3.5 py-2 text-[12px] shadow-xl dark:border-[#2a332f] dark:bg-[#161c1a]">
      <p className="text-[#5a635e] dark:text-[#929e98]">{item.label}</p>
      <p className="tabular font-display text-base font-bold text-[#0f1714] dark:text-white">
        {item.value}
      </p>
    </div>
  )
}

function Overview() {
  const { theme } = useSession()
  const isDark = theme === 'dark'
  const q = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data,
  })

  if (q.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-60" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((x) => (
            <Skeleton key={x} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  if (q.error) return <AlertBanner tone="error">{errorText(q.error)}</AlertBanner>

  const customers = Number(q.data.customers ?? 0)
  const active = Number(q.data.activeAccounts ?? 0)
  const blocked = Number(q.data.blockedAccounts ?? 0)
  const pct = Math.round((active / Math.max(1, active + blocked)) * 100)

  const chart = [
    { label: 'Customers', value: customers, color: isDark ? '#d4b577' : '#0f1714' },
    { label: 'Active accounts', value: active, color: isDark ? '#22a87b' : '#0e6245' },
    { label: 'Blocked accounts', value: blocked, color: isDark ? '#e5484d' : '#b42318' },
  ]

  return (
    <div className="space-y-5">
      <PageTitle
        title="Admin overview"
        subtitle="Faiz Bank operational snapshot across customers, accounts, and ledger volume."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Customers" value={customers.toLocaleString()} hint="Registered profiles" icon={Users} />
        <StatCard label="Active accounts" value={active.toLocaleString()} hint={`${pct}% operational`} icon={Wallet} accent />
        <StatCard label="Blocked accounts" value={blocked.toLocaleString()} hint="Restricted from transfers" icon={AlertTriangle} />
        <StatCard label="Ledger volume" value={money(q.data.volume)} hint="Cumulative value" icon={ShieldCheck} accent />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <section className={`${panel} lg:col-span-8`}>
          <div className="border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
            <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
              Platform distribution
            </h2>
          </div>
          <div className="h-[260px] p-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? '#202825' : '#e5e7e3'} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: isDark ? '#8a9790' : '#5a635e' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: isDark ? '#8a9790' : '#6c7570' }} />
                <Tooltip cursor={{ fill: isDark ? 'rgba(200,169,106,0.06)' : 'rgba(14,98,69,0.04)' }} content={<AdminChartTooltip />} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {chart.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className={`${panel} lg:col-span-4`}>
          <div className="border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
            <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
              Quick workflows
            </h2>
          </div>
          <div className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
            {[
              ['/admin/customers', 'Customers', 'Statuses & adjustments', Users],
              ['/admin/transactions', 'Transactions', 'Search & reversals', Activity],
              ['/admin/reconciliation', 'Reconciliation', 'Journal balance check', Scale],
              ['/admin/audit', 'Audit log', 'Immutable action trail', ShieldCheck],
            ].map(([to, label, sub, Icon]) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[#f7f8f6] dark:hover:bg-[#171f1c]"
              >
                <span className="grid size-8 place-items-center rounded-lg border border-[#e2e4e0] bg-[#f5f6f4] text-[#0e6245] dark:border-[#26302c] dark:bg-[#181f1c] dark:text-[#45cfa0]">
                  <Icon size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#0f1714] dark:text-[#f4f3ee]">{label}</p>
                  <p className="text-[11.5px] text-[#6c7570] dark:text-[#86938c]">{sub}</p>
                </div>
                <ArrowRight size={14} className="text-[#8e9993]" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function CustomerDetail({ id, back }) {
  const cache = useQueryClient()
  const notify = useToast()
  const [notice, setNotice] = useState(null)
  const [statusModal, setStatusModal] = useState(null)

  const profileForm = useForm({
    resolver: zodResolver(
      z.object({
        fullName: z.string().trim().min(2),
        mobile: z.string().regex(/^\+?[0-9]{8,15}$/),
        address: z.string().trim().min(5),
      }),
    ),
  })

  const q = useQuery({
    queryKey: ['adminCustomer', id],
    queryFn: async () => (await api.get(`/admin/customers/${id}`)).data,
  })
  const c = q.data?.[0]

  useEffect(() => {
    if (c) {
      profileForm.reset({
        fullName: c.fullName ?? '',
        mobile: c.mobile ?? '',
        address: c.address ?? '',
      })
    }
  }, [c?.version, id])

  const update = useMutation({
    mutationFn: ({ accountId, status, reason }) =>
      api.patch(`/admin/accounts/${accountId}/status`, { status, reason }),
    onSuccess: () => {
      setNotice({ tone: 'success', text: 'Account status updated.' })
      notify('Account status updated.', 'success')
      setStatusModal(null)
      cache.invalidateQueries({ queryKey: ['adminCustomer', id] })
      cache.invalidateQueries({ queryKey: ['adminDashboard'] })
    },
    onError: (e) => {
      const msg = errorText(e)
      setNotice({ tone: 'error', text: msg })
      notify(msg, 'error')
    },
  })

  const adjust = useMutation({
    mutationFn: ({ accountId, ...body }) =>
      api.post(`/admin/accounts/${accountId}/adjustments`, body),
    onSuccess: () => {
      setNotice({ tone: 'success', text: 'Adjustment posted to ledger.' })
      notify('Adjustment recorded.', 'success')
      cache.invalidateQueries({ queryKey: ['adminCustomer', id] })
      cache.invalidateQueries({ queryKey: ['adminDashboard'] })
    },
    onError: (e) => {
      const msg = errorText(e)
      setNotice({ tone: 'error', text: msg })
      notify(msg, 'error')
    },
  })

  const edit = useMutation({
    mutationFn: (body) => api.put(`/admin/customers/${id}`, body),
    onSuccess: () => {
      setNotice({ tone: 'success', text: 'Customer profile saved.' })
      notify('Customer profile saved.', 'success')
      cache.invalidateQueries({ queryKey: ['adminCustomer', id] })
      cache.invalidateQueries({ queryKey: ['adminCustomers'] })
    },
    onError: (e) => {
      const msg = errorText(e)
      setNotice({ tone: 'error', text: msg })
      notify(msg, 'error')
    },
  })

  if (q.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-60" />
      </div>
    )
  }
  if (q.error) return <AlertBanner tone="error">{errorText(q.error)}</AlertBanner>
  const customers = q.data

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={back} className={secondary}>
          <ArrowLeft size={14} /> Back to customers
        </button>
        <span className="font-mono text-[11px] text-[#7a847e]">Customer #{id} · v{c.version}</span>
      </div>

      <section className="faiz-architectural-bg flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#23302b] p-6 text-[#f4f3ee]">
        <div className="flex items-center gap-4">
          <span className="grid size-13 place-items-center rounded-xl border border-[#c8a96a]/50 bg-[#16211d] font-display text-base font-bold text-[#d4b577]">
            {initialsOf(c.fullName)}
          </span>
          <div>
            <h2 className="font-display text-xl font-bold text-white">{c.fullName}</h2>
            <p className="mt-0.5 font-mono text-[12px] text-[#9fb0a8]">
              {c.email} · {c.mobile} · DOB {c.dateOfBirth}
            </p>
          </div>
        </div>
        <span className="text-[12.5px] text-[#bfd0c8]">{c.address}</span>
      </section>

      {notice && <AlertBanner tone={notice.tone}>{notice.text}</AlertBanner>}

      <section className={panel}>
        <div className="border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
          <h3 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
            Edit contact record
          </h3>
        </div>
        <form
          className="grid gap-3 p-5 sm:grid-cols-[1fr_1fr_1.4fr_auto] sm:items-end"
          onSubmit={profileForm.handleSubmit((d) => edit.mutate({ ...d, version: c.version }))}
        >
          {[
            ['fullName', 'Full name'],
            ['mobile', 'Mobile'],
            ['address', 'Address'],
          ].map(([key, label]) => (
            <label key={key} className="text-[12px] font-semibold text-[#2a3530] dark:text-[#dce2df]">
              {label}
              <input className={`${field} mt-1`} {...profileForm.register(key)} />
            </label>
          ))}
          <button className={button} disabled={edit.isPending}>
            {edit.isPending ? 'Saving…' : 'Save'}
          </button>
        </form>
      </section>

      {customers.map((a) => (
        <section key={a.accountId} className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e4e0] px-5 py-4 dark:border-[#232b28]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[14px] font-semibold text-[#0f1714] dark:text-white">
                  {formatAccountNumber(a.accountNumber)}
                </span>
                <CopyButton value={a.accountNumber} label="Copy account number" iconSize={12} />
                <StatusBadge status={a.type} />
                <StatusBadge status={a.status} dot />
              </div>
              <p className="tabular font-display mt-1 text-2xl font-bold text-[#0f1714] dark:text-white">
                {money(a.balance)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {['ACTIVE', 'FROZEN', 'BLOCKED', 'CLOSED']
                .filter((x) => x !== a.status)
                .map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`${secondary} !px-3 !py-1.5 font-mono text-[11px] ${
                      s === 'BLOCKED' || s === 'CLOSED'
                        ? 'hover:border-[#fecdca] hover:bg-[#fef3f2] hover:text-[#b42318] dark:hover:border-[#4d201e] dark:hover:bg-[#2a1212] dark:hover:text-[#fca5a5]'
                        : ''
                    }`}
                    onClick={() =>
                      setStatusModal({
                        accountId: a.accountId,
                        accountNumber: a.accountNumber,
                        status: s,
                      })
                    }
                  >
                    Set {s}
                  </button>
                ))}
            </div>
          </div>

          <form
            className="grid gap-3 p-5 sm:grid-cols-[150px_130px_1fr_auto] sm:items-end"
            onSubmit={(e) => {
              e.preventDefault()
              const formEl = e.currentTarget
              const d = Object.fromEntries(new FormData(formEl))
              adjust.mutate(
                {
                  accountId: a.accountId,
                  amount: Number(d.amount).toFixed(2),
                  direction: d.direction,
                  reason: d.reason,
                },
                { onSuccess: () => formEl.reset() },
              )
            }}
          >
            <label className="text-[12px] font-semibold text-[#2a3530] dark:text-[#dce2df]">
              Adjustment (₹)
              <input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00" className={`${field} tabular mt-1 font-mono`} />
            </label>
            <label className="text-[12px] font-semibold text-[#2a3530] dark:text-[#dce2df]">
              Direction
              <select name="direction" className={`${field} mt-1`}>
                <option value="CREDIT">CREDIT</option>
                <option value="DEBIT">DEBIT</option>
              </select>
            </label>
            <label className="text-[12px] font-semibold text-[#2a3530] dark:text-[#dce2df]">
              Audit reason
              <input name="reason" maxLength={255} required placeholder="Fee waiver or correction" className={`${field} mt-1`} />
            </label>
            <button className={accentButton} disabled={adjust.isPending}>
              Post adjustment
            </button>
          </form>
        </section>
      ))}

      <ReasonModal
        open={!!statusModal}
        onClose={() => !update.isPending && setStatusModal(null)}
        title={`Set account to ${statusModal?.status ?? ''}`}
        description={`Account ${statusModal?.accountNumber ?? ''}`}
        confirmLabel={`Confirm ${statusModal?.status ?? ''}`}
        tone={statusModal?.status === 'BLOCKED' || statusModal?.status === 'CLOSED' ? 'danger' : 'primary'}
        busy={update.isPending}
        onConfirm={(reason) => statusModal && update.mutate({ ...statusModal, reason })}
      />
    </div>
  )
}

function Customers() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [picked, setPicked] = useState(null)

  const rows = useQuery({
    queryKey: ['adminCustomers', q, page],
    queryFn: async () => (await api.get('/admin/customers', { params: { q, page } })).data,
  })

  if (picked) return <CustomerDetail id={picked} back={() => setPicked(null)} />

  return (
    <div className="space-y-5">
      <PageTitle
        title="Customers"
        subtitle="Directory search, status controls, and audited balance adjustments."
      />
      <section className={panel}>
        <div className="border-b border-[#e2e4e0] bg-[#fafbf9] p-4 dark:border-[#232b28] dark:bg-[#151c19]">
          <label className="relative block max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7c8680]" />
            <input
              className={`${field} pl-10`}
              placeholder="Search name, email, or account number…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(0)
              }}
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          {rows.isLoading ? (
            <div className="space-y-2.5 p-5">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : rows.error ? (
            <div className="p-5">
              <AlertBanner tone="error">{errorText(rows.error)}</AlertBanner>
            </div>
          ) : rows.data.length === 0 ? (
            <Empty icon={Search} title="No customers found" />
          ) : (
            <table className="w-full min-w-[540px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e2e4e0] font-mono text-[10px] uppercase tracking-wider text-[#6c7570] dark:border-[#232b28] dark:text-[#86938c]">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
                {rows.data.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setPicked(r.id)}
                    className="cursor-pointer transition-colors hover:bg-[#f7f8f6] dark:hover:bg-[#171f1c]"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid size-8 place-items-center rounded-lg border border-[#d6ccb2] bg-[#faf6ec] font-mono text-[11px] font-bold text-[#7a5d22] dark:border-[#4b3e22] dark:bg-[#1c1810] dark:text-[#d9bd82]">
                          {initialsOf(r.fullName)}
                        </span>
                        <span className="font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                          {r.fullName}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-[#5a635e] dark:text-[#929e98]">
                      {r.email}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setPicked(r.id)
                        }}
                        className="font-semibold text-[#0e6245] hover:underline dark:text-[#3cd09d]"
                      >
                        Review →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <Pagination page={page} hasNext={(rows.data?.length ?? 0) >= 20} onPage={setPage} />
      </section>
    </div>
  )
}

function Transactions() {
  const notify = useToast()
  const [page, setPage] = useState(0)
  const [type, setType] = useState('')
  const [reference, setReference] = useState('')
  const [notice, setNotice] = useState(null)
  const [reversalTarget, setReversalTarget] = useState(null)

  const q = useQuery({
    queryKey: ['adminTransactions', page, type, reference],
    queryFn: async () =>
      (
        await api.get('/admin/transactions', {
          params: { page, type: type || undefined, q: reference || undefined },
        })
      ).data,
  })

  const reversal = useMutation({
    mutationFn: ({ ref, reason }) =>
      api.post(`/admin/transactions/${encodeURIComponent(ref)}/reversal`, { reason }),
    onSuccess: ({ data }) => {
      const msg = `Reversal ${data.reference} posted.`
      setNotice({ tone: 'success', text: msg })
      notify(msg, 'success')
      setReversalTarget(null)
      q.refetch()
    },
    onError: (e) => {
      const msg = errorText(e)
      setNotice({ tone: 'error', text: msg })
      notify(msg, 'error')
    },
  })

  return (
    <div className="space-y-5">
      <PageTitle
        title="Transactions"
        subtitle="System-wide ledger entries and audited compensating reversals."
      />
      <section className={panel}>
        <div className="grid gap-3 border-b border-[#e2e4e0] bg-[#fafbf9] p-4 sm:grid-cols-[1fr_220px] dark:border-[#232b28] dark:bg-[#151c19]">
          <label className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7c8680]" />
            <input
              className={`${field} pl-10 font-mono text-[12.5px]`}
              placeholder="Reference contains…"
              value={reference}
              onChange={(e) => {
                setReference(e.target.value)
                setPage(0)
              }}
            />
          </label>
          <select
            className={field}
            value={type}
            onChange={(e) => {
              setType(e.target.value)
              setPage(0)
            }}
          >
            <option value="">All types</option>
            {['DEPOSIT', 'WITHDRAWAL', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT', 'REVERSAL'].map(
              (x) => (
                <option key={x} value={x}>
                  {x.replaceAll('_', ' ')}
                </option>
              ),
            )}
          </select>
        </div>

        {notice && (
          <div className="px-5 pt-4">
            <AlertBanner tone={notice.tone}>{notice.text}</AlertBanner>
          </div>
        )}

        <div className="overflow-x-auto">
          {q.isLoading ? (
            <div className="space-y-2.5 p-5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : q.error ? (
            <div className="p-5">
              <AlertBanner tone="error">{errorText(q.error)}</AlertBanner>
            </div>
          ) : !q.data?.length ? (
            <Empty icon={Search} title="No transactions found" />
          ) : (
            <table className="w-full min-w-[780px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e2e4e0] font-mono text-[10px] uppercase tracking-wider text-[#6c7570] dark:border-[#232b28] dark:text-[#86938c]">
                  <th className="px-5 py-3 font-medium">Posted</th>
                  <th className="px-3 py-3 font-medium">Account</th>
                  <th className="px-3 py-3 font-medium">Reference</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
                {q.data.map((r) => (
                  <tr key={r.id} className="hover:bg-[#f7f8f6] dark:hover:bg-[#171f1c]">
                    <td className="px-5 py-3 text-[12px] text-[#5a635e] dark:text-[#929e98]">
                      {stamp(r.createdAt)}
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-[#0f1714] dark:text-[#e4e8e6]">
                      {r.accountNumber}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[#0f1714] dark:text-[#e4e8e6]">
                        {r.reference}
                        <CopyButton value={r.reference} label="Copy reference" iconSize={12} />
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <TxIcon type={r.type} direction={r.direction} size={13} />
                        <StatusBadge status={r.type} />
                      </div>
                    </td>
                    <td className="tabular px-3 py-3 text-right font-mono font-semibold text-[#0f1714] dark:text-white">
                      {money(r.amount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        disabled={r.type === 'REVERSAL'}
                        onClick={() => setReversalTarget(r)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d6d9d4] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#b42318] transition hover:border-[#fecdca] hover:bg-[#fef3f2] disabled:cursor-not-allowed disabled:opacity-35 dark:border-[#2a332f] dark:text-[#fca5a5] dark:hover:border-[#4d201e] dark:hover:bg-[#2a1212]"
                      >
                        <Undo2 size={12} /> Reverse
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <Pagination page={page} hasNext={(q.data?.length ?? 0) >= 20} onPage={setPage} />
      </section>

      <ReasonModal
        open={!!reversalTarget}
        onClose={() => !reversal.isPending && setReversalTarget(null)}
        title="Reverse transaction"
        description={
          reversalTarget
            ? `${reversalTarget.reference} · ${money(reversalTarget.amount)} · ${reversalTarget.accountNumber}`
            : ''
        }
        confirmLabel="Post reversal"
        tone="danger"
        busy={reversal.isPending}
        onConfirm={(reason) =>
          reversalTarget && reversal.mutate({ ref: reversalTarget.reference, reason })
        }
      />
    </div>
  )
}

function ReconciliationTable({ rows }) {
  if (!rows?.length) {
    return (
      <div className="flex items-center gap-2 px-5 py-4 text-[13px] font-medium text-[#0e6245] dark:text-[#45cfa0]">
        <CheckCircle2 size={16} />
        No discrepancies detected in this check.
      </div>
    )
  }
  const cols = Object.keys(rows[0])
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-[12.5px]">
        <thead>
          <tr className="border-b border-[#e2e4e0] bg-[#fafbf9] font-mono text-[10px] uppercase tracking-wider text-[#6c7570] dark:border-[#232b28] dark:bg-[#151c19] dark:text-[#86938c]">
            {cols.map((col) => (
              <th key={col} className="px-5 py-2.5 font-medium">
                {col.replace(/([A-Z])/g, ' $1')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
          {rows.map((row, idx) => (
            <tr key={idx}>
              {cols.map((col) => (
                <td key={col} className="tabular px-5 py-3 font-mono text-[#0f1714] dark:text-[#e4e8e6]">
                  {String(row[col] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Reconciliation() {
  const q = useQuery({
    queryKey: ['reconciliation'],
    queryFn: async () => (await api.get('/admin/reconciliation')).data,
  })

  return (
    <div className="space-y-5">
      <PageTitle
        title="Reconciliation"
        subtitle="Verify double-entry journal totals against live Faiz Bank account balances."
        action={
          <button
            type="button"
            className={secondary}
            disabled={q.isFetching}
            onClick={() => q.refetch()}
          >
            <RefreshCw size={14} className={q.isFetching ? 'animate-spin' : ''} />
            {q.isFetching ? 'Running…' : 'Run check again'}
          </button>
        }
      />

      {q.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-20" />
          <Skeleton className="h-40" />
        </div>
      ) : q.error ? (
        <AlertBanner tone="error">{errorText(q.error)}</AlertBanner>
      ) : (
        <>
          <section
            className={`${panel} flex flex-wrap items-center justify-between gap-4 border-l-4 p-5 ${
              q.data.balanced ? 'border-l-[#0e6245] dark:border-l-[#22a87b]' : 'border-l-[#b42318]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <span
                className={`grid size-11 place-items-center rounded-xl border ${
                  q.data.balanced
                    ? 'border-[#c2e2d5] bg-[#eaf5f0] text-[#0e6245] dark:border-[#1e4637] dark:bg-[#10261e] dark:text-[#45cfa0]'
                    : 'border-[#fecdca] bg-[#fef3f2] text-[#b42318] dark:border-[#4d201e] dark:bg-[#2a1212] dark:text-[#fca5a5]'
                }`}
              >
                {q.data.balanced ? <ShieldCheck size={22} /> : <ShieldAlert size={22} />}
              </span>
              <div>
                <h2 className="font-display text-[17px] font-bold text-[#0f1714] dark:text-white">
                  {q.data.balanced ? 'All ledger checks passed' : 'Discrepancies found'}
                </h2>
                <p className="font-mono text-[11.5px] text-[#5a635e] dark:text-[#929e98]">
                  {q.data.unbalancedJournals.length} unbalanced journals ·{' '}
                  {q.data.accountBalanceMismatches.length} account balance mismatches
                </p>
              </div>
            </div>
            <StatusBadge status={q.data.balanced ? 'ACTIVE' : 'BLOCKED'} dot />
          </section>

          <section className={panel}>
            <div className="flex items-center justify-between border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
              <h3 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                Unbalanced journals
              </h3>
              <span className="font-mono text-[11.5px] font-semibold text-[#5a635e]">
                {q.data.unbalancedJournals.length}
              </span>
            </div>
            <ReconciliationTable rows={q.data.unbalancedJournals} />
          </section>

          <section className={panel}>
            <div className="flex items-center justify-between border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
              <h3 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                Account balance mismatches
              </h3>
              <span className="font-mono text-[11.5px] font-semibold text-[#5a635e]">
                {q.data.accountBalanceMismatches.length}
              </span>
            </div>
            <ReconciliationTable rows={q.data.accountBalanceMismatches} />
          </section>
        </>
      )}
    </div>
  )
}

function Audit() {
  const [page, setPage] = useState(0)
  const q = useQuery({
    queryKey: ['adminAudit', page],
    queryFn: async () => (await api.get('/admin/audit-logs', { params: { page } })).data,
  })

  return (
    <div className="space-y-5">
      <PageTitle
        title="Audit log"
        subtitle="Immutable record of every administrative action at Faiz Bank."
      />
      <section className={panel}>
        {q.isLoading ? (
          <div className="space-y-2.5 p-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : q.error ? (
          <div className="p-5">
            <AlertBanner tone="error">{errorText(q.error)}</AlertBanner>
          </div>
        ) : !q.data.length ? (
          <Empty icon={Activity} title="No audit entries yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e2e4e0] font-mono text-[10px] uppercase tracking-wider text-[#6c7570] dark:border-[#232b28] dark:text-[#86938c]">
                  <th className="px-5 py-3 font-medium">Time</th>
                  <th className="px-3 py-3 font-medium">Action</th>
                  <th className="px-3 py-3 font-medium">Target</th>
                  <th className="px-3 py-3 font-medium">Reason</th>
                  <th className="px-5 py-3 font-medium">Actor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
                {q.data.map((r) => (
                  <tr key={r.id} className="hover:bg-[#f7f8f6] dark:hover:bg-[#171f1c]">
                    <td className="px-5 py-3">
                      <span className="font-medium text-[#0f1714] dark:text-[#f4f3ee]">
                        {relativeTime(r.createdAt)}
                      </span>
                      <span className="ml-2 font-mono text-[11px] text-[#7a847e]">
                        {stamp(r.createdAt)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={r.action} />
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-[#4c5651] dark:text-[#a2afa8]">
                      {r.targetType} #{r.targetId}
                    </td>
                    <td className="max-w-xs truncate px-3 py-3 text-[#2a3530] dark:text-[#dce2df]">
                      {r.note}
                    </td>
                    <td className="px-5 py-3 font-mono text-[12px] text-[#4c5651] dark:text-[#a2afa8]">
                      {r.actor}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} hasNext={(q.data?.length ?? 0) >= 20} onPage={setPage} />
      </section>
    </div>
  )
}

export default function AdminPages({ page }) {
  if (page === 'dashboard') return <Overview />
  if (page === 'customers') return <Customers />
  if (page === 'transactions') return <Transactions />
  if (page === 'reconciliation') return <Reconciliation />
  return <Audit />
}
