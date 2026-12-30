import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { z } from 'zod'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  CheckCheck,
  Download,
  FileDown,
  RotateCcw,
  Search,
  Send,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { api } from './api/client'
import Profile from './Profile'
import { useSession, useToast } from './App'
import {
  AlertBanner,
  ConfirmModal,
  CopyButton,
  Drawer,
  Empty,
  FaizMetalCard,
  PageTitle,
  Pagination,
  Skeleton,
  StatCard,
  StatusBadge,
  TxIcon,
  accentButton,
  button,
  errorText,
  field,
  formatAccountNumber,
  money,
  panel,
  relativeTime,
  secondary,
  shortDate,
  stamp,
} from './components/ui'

const transferSchema = z.object({
  amount: z.coerce
    .number()
    .positive('Enter an amount greater than zero.')
    .max(200000, 'Maximum ₹2,00,000 per transaction.'),
  toAccountNumber: z.string().optional(),
})

function download(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-[#d6d9d4] bg-white px-3.5 py-2.5 text-[12px] shadow-xl dark:border-[#2a332f] dark:bg-[#161c1a]">
      <p className="font-mono text-[11px] font-semibold text-[#5a635e] dark:text-[#929e98]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="capitalize text-[#4c5651] dark:text-[#a8b3ad]">{entry.dataKey}</span>
            <span className="tabular font-mono font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
              {money(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function CashflowChart({ rows }) {
  const { theme } = useSession()
  const isDark = theme === 'dark'

  const data = useMemo(() => {
    const map = new Map()
    for (const r of [...rows].reverse()) {
      const key = shortDate(r.createdAt)
      if (!map.has(key)) map.set(key, { date: key, credits: 0, debits: 0 })
      const bucket = map.get(key)
      if (r.direction === 'CREDIT') bucket.credits += Number(r.amount)
      else bucket.debits += Number(r.amount)
    }
    return [...map.values()]
  }, [rows])

  return (
    <div className="h-[240px] w-full">
      {!data.length ? (
        <Empty
          icon={TrendingUp}
          title="No cashflow data yet"
          text="Complete a deposit or transfer to visualize your credits and debits."
        />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: -8, right: 8, top: 8, bottom: 0 }} barGap={4}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={isDark ? '#202825' : '#e5e7e3'}
            />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: isDark ? '#8a9790' : '#6c7570' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: isDark ? '#8a9790' : '#6c7570' }}
              tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
            />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(200,169,106,0.06)' : 'rgba(14,98,69,0.04)' }}
              content={<CashflowTooltip />}
            />
            <Bar
              dataKey="credits"
              fill={isDark ? '#22a87b' : '#0e6245'}
              radius={[5, 5, 0, 0]}
              maxBarSize={30}
            />
            <Bar
              dataKey="debits"
              fill={isDark ? '#c8a96a' : '#b8944a'}
              radius={[5, 5, 0, 0]}
              maxBarSize={30}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

function TransactionDrawer({ open, onClose, account, reference }) {
  const detail = useQuery({
    queryKey: ['transactionDetail', account, reference],
    enabled: open && !!reference && !!account,
    queryFn: async () =>
      (
        await api.get(`/transactions/${encodeURIComponent(reference)}`, {
          params: { accountNumber: account },
        })
      ).data,
  })

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Transaction receipt"
      subtitle={reference || 'Faiz Bank Ledger'}
    >
      {detail.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-44" />
        </div>
      ) : detail.error ? (
        <AlertBanner tone="error">{errorText(detail.error)}</AlertBanner>
      ) : detail.data ? (
        <div className="space-y-5">
          <div className="faiz-metal-card rounded-xl border border-[#2a3832] p-5 text-[#f4f3ee]">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10.5px] uppercase tracking-widest text-[#d4b577]">
                {detail.data.type.replaceAll('_', ' ')}
              </span>
              <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] uppercase">
                {detail.data.direction}
              </span>
            </div>
            <p className="tabular font-display mt-3 text-3xl font-bold tracking-[-0.03em] text-white">
              {detail.data.direction === 'CREDIT' ? '+' : '−'}
              {money(detail.data.amount)}
            </p>
            <p className="mt-1 text-[12px] text-[#9fb0a8]">Posted {stamp(detail.data.createdAt)}</p>
          </div>

          <dl className="divide-y divide-[#eaede8] rounded-xl border border-[#e2e4e0] bg-[#fafbf9] px-4 text-[13px] dark:divide-[#202825] dark:border-[#232b28] dark:bg-[#151c19]">
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Reference ID</dt>
              <dd className="flex items-center gap-1 font-mono text-[12px] font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                {detail.data.reference}
                <CopyButton value={detail.data.reference} label="Copy reference" iconSize={12} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Account</dt>
              <dd className="font-mono text-[12px] text-[#0f1714] dark:text-[#f4f3ee]">
                {formatAccountNumber(account)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-3">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Balance after</dt>
              <dd className="tabular font-mono font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                {money(detail.data.balanceAfter)}
              </dd>
            </div>
            <div className="py-3">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Description</dt>
              <dd className="mt-1 font-medium text-[#0f1714] dark:text-[#f4f3ee]">
                {detail.data.description || '—'}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}
    </Drawer>
  )
}

function MoveMoneyDesk({ account, onDone }) {
  const [kind, setKind] = useState('deposit')
  const [note, setNote] = useState(null)
  const [confirmState, setConfirmState] = useState(null)
  const [checkingRecipient, setCheckingRecipient] = useState(false)
  const notify = useToast()
  const form = useForm({ resolver: zodResolver(transferSchema) })

  const move = useMutation({
    mutationFn: async ({ amount, toAccountNumber }) => {
      const path = kind === 'transfer' ? '/transfers' : `/transactions/${kind}`
      return api.post(
        path,
        {
          accountNumber: account,
          toAccountNumber: toAccountNumber?.trim(),
          amount: Number(amount).toFixed(2),
        },
        { headers: { 'Idempotency-Key': crypto.randomUUID() } },
      )
    },
    onSuccess: async ({ data }) => {
      const label = kind === 'deposit' ? 'Deposit' : kind === 'withdraw' ? 'Withdrawal' : 'Transfer'
      const msg = `${label} posted · Ref ${data.reference}`
      setNote({ tone: 'success', text: msg })
      notify(msg, 'success')
      setConfirmState(null)
      form.reset()
      await onDone()
    },
    onError: (e) => {
      const msg = errorText(e)
      setNote({ tone: 'error', text: msg })
      notify(msg, 'error')
      setConfirmState(null)
    },
  })

  async function submit(data) {
    setNote(null)
    if (kind === 'transfer') {
      if (!data.toAccountNumber?.trim()) {
        form.setError('toAccountNumber', { message: 'Recipient account is required.' })
        return
      }
      setCheckingRecipient(true)
      try {
        const { data: recipient } = await api.get('/accounts/recipient', {
          params: { accountNumber: data.toAccountNumber.trim() },
        })
        setConfirmState({ ...data, recipientName: recipient.name })
      } catch (e) {
        setNote({ tone: 'error', text: errorText(e) })
      } finally {
        setCheckingRecipient(false)
      }
      return
    }
    move.mutate(data)
  }

  return (
    <section className={panel}>
      <div className="flex items-center justify-between border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg border border-[#c2e2d5] bg-[#eaf5f0] text-[#0e6245] dark:border-[#1e4637] dark:bg-[#10261e] dark:text-[#45cfa0]">
            <Send size={14} />
          </span>
          <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
            Move money
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#9e7c37] dark:text-[#d4b577]">
          instant
        </span>
      </div>

      <div className="p-5">
        {/* Segmented pill tabs */}
        <div className="mb-4 flex rounded-xl bg-[#f1f3ef] p-1 dark:bg-[#181f1c]">
          {[
            ['deposit', 'Deposit'],
            ['withdraw', 'Withdraw'],
            ['transfer', 'Transfer'],
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setKind(v)
                setNote(null)
                form.reset()
              }}
              className={`relative flex-1 rounded-lg py-2 text-[12.5px] font-semibold transition ${
                kind === v
                  ? 'text-[#0f1714] dark:text-white'
                  : 'text-[#626c66] hover:text-[#0f1714] dark:text-[#8c9992] dark:hover:text-white'
              }`}
            >
              {kind === v && (
                <motion.span
                  layoutId="faiz-move-tab"
                  className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-[#0d1210]"
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        <form className="space-y-3.5" onSubmit={form.handleSubmit(submit)}>
          {kind === 'transfer' && (
            <label className="block text-[12px] font-semibold text-[#2a3530] dark:text-[#dce2df]">
              Recipient account
              <input
                className={`${field} mt-1 font-mono`}
                placeholder="e.g. 1000000002"
                {...form.register('toAccountNumber')}
              />
              {form.formState.errors.toAccountNumber && (
                <span className="mt-1 block text-[11.5px] text-[#b42318] dark:text-[#fca5a5]">
                  {form.formState.errors.toAccountNumber.message}
                </span>
              )}
            </label>
          )}

          <label className="block text-[12px] font-semibold text-[#2a3530] dark:text-[#dce2df]">
            Amount (INR)
            <div className="relative mt-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-display text-[15px] font-bold text-[#7c8680]">
                ₹
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                className={`${field} tabular pl-8 font-display text-[16px] font-bold`}
                {...form.register('amount')}
              />
            </div>
            {form.formState.errors.amount && (
              <span className="mt-1 block text-[11.5px] text-[#b42318] dark:text-[#fca5a5]">
                {form.formState.errors.amount.message}
              </span>
            )}
          </label>

          <div className="grid grid-cols-4 gap-1.5">
            {[500, 1000, 5000, 10000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => form.setValue('amount', amt, { shouldValidate: true })}
                className="rounded-lg border border-[#dde0da] bg-[#f7f8f6] py-1.5 font-mono text-[11px] font-semibold text-[#424d47] transition hover:border-[#0e6245] hover:bg-[#eaf5f0] hover:text-[#0e6245] dark:border-[#2a332f] dark:bg-[#171d1b] dark:text-[#a2afa8] dark:hover:border-[#22a87b] dark:hover:bg-[#10261e] dark:hover:text-[#5ed9af]"
              >
                +₹{amt >= 1000 ? `${amt / 1000}k` : amt}
              </button>
            ))}
          </div>

          <button
            className={`${accentButton} w-full !py-2.5`}
            disabled={move.isPending || checkingRecipient || !account}
          >
            {checkingRecipient
              ? 'Verifying recipient…'
              : move.isPending
                ? 'Processing…'
                : kind === 'deposit'
                  ? 'Deposit to account'
                  : kind === 'withdraw'
                    ? 'Withdraw funds'
                    : 'Verify & continue'}
          </button>

          {note && <AlertBanner tone={note.tone}>{note.text}</AlertBanner>}
        </form>
      </div>

      <ConfirmModal
        open={!!confirmState}
        onClose={() => !move.isPending && setConfirmState(null)}
        title="Confirm Faiz Bank transfer"
        subtitle="Please review recipient details before posting."
        confirmLabel={move.isPending ? 'Posting…' : 'Send transfer'}
        busy={move.isPending}
        onConfirm={() => confirmState && move.mutate(confirmState)}
      >
        {confirmState && (
          <dl className="divide-y divide-[#eaede8] rounded-xl border border-[#e2e4e0] bg-[#fafbf9] px-4 text-[13px] dark:divide-[#202825] dark:border-[#232b28] dark:bg-[#161c1a]">
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Recipient</dt>
              <dd className="font-semibold text-[#0f1714] dark:text-white">
                {confirmState.recipientName}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Account</dt>
              <dd className="font-mono text-[#0f1714] dark:text-[#e4e8e6]">
                {formatAccountNumber(confirmState.toAccountNumber)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-[#5a635e] dark:text-[#8f9c96]">Amount</dt>
              <dd className="tabular font-display font-bold text-[#0e6245] dark:text-[#3cd09d]">
                {money(confirmState.amount)}
              </dd>
            </div>
          </dl>
        )}
      </ConfirmModal>
    </section>
  )
}

function Dashboard() {
  const navigate = useNavigate()
  const notify = useToast()
  const [accountNumber, setAccountNumber] = useState('')
  const [visible, setVisible] = useState(true)
  const [selectedRef, setSelectedRef] = useState('')
  const [dirFilter, setDirFilter] = useState('ALL')
  const [quickSearch, setQuickSearch] = useState('')

  const accounts = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => (await api.get('/accounts')).data,
  })
  const active = accountNumber || accounts.data?.[0]?.accountNumber || ''
  const transactions = useQuery({
    queryKey: ['recentTransactions', active],
    enabled: !!active,
    queryFn: async () =>
      (await api.get('/transactions', { params: { accountNumber: active, page: 0 } })).data,
  })

  if (accounts.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-56 lg:col-span-5" />
          <Skeleton className="h-56 lg:col-span-7" />
        </div>
        <Skeleton className="h-80" />
      </div>
    )
  }

  if (accounts.error) return <AlertBanner tone="error">{errorText(accounts.error)}</AlertBanner>

  const accountList = accounts.data ?? []
  const current = accountList.find((a) => a.accountNumber === active)
  const rows = transactions.data ?? []
  const totalCredits = rows
    .filter((r) => r.direction === 'CREDIT')
    .reduce((s, r) => s + Number(r.amount), 0)
  const totalDebits = rows
    .filter((r) => r.direction === 'DEBIT')
    .reduce((s, r) => s + Number(r.amount), 0)
  const netFlow = totalCredits - totalDebits

  const filteredRows = rows.filter((r) => {
    if (dirFilter !== 'ALL' && r.direction !== dirFilter) return false
    const q = quickSearch.trim().toLowerCase()
    if (!q) return true
    return (
      String(r.reference ?? '').toLowerCase().includes(q) ||
      String(r.description ?? '').toLowerCase().includes(q) ||
      String(r.type ?? '').toLowerCase().includes(q)
    )
  })

  async function quickExport() {
    if (!active) return
    try {
      const response = await api.get('/statements/csv', {
        params: { accountNumber: active },
        responseType: 'blob',
      })
      download(response.data, `faiz-bank-statement-${active}.csv`)
      notify('Statement exported (CSV).', 'success')
    } catch (e) {
      notify(errorText(e), 'error')
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle
        title="Overview"
        subtitle="Your Faiz Bank balances, cashflow, and quick ledger desk."
        action={
          <>
            {accountList.length > 1 && (
              <div className="flex flex-wrap gap-1 rounded-lg border border-[#d6d9d4] bg-white p-1 dark:border-[#2a332f] dark:bg-[#161c1a]">
                {accountList.map((a) => (
                  <button
                    key={a.accountNumber}
                    type="button"
                    onClick={() => setAccountNumber(a.accountNumber)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                      a.accountNumber === active
                        ? 'bg-[#0f1714] text-[#f4f3ee] dark:bg-[#22a87b] dark:text-[#08120e]'
                        : 'text-[#5a635e] hover:text-[#0f1714] dark:text-[#929e98]'
                    }`}
                  >
                    {a.type} · {a.accountNumber.slice(-4)}
                  </button>
                ))}
              </div>
            )}
            <button type="button" onClick={quickExport} className={secondary} disabled={!active}>
              <Download size={14} /> Export CSV
            </button>
            <button type="button" onClick={() => navigate('/transactions')} className={button}>
              Full ledger <ArrowRight size={14} />
            </button>
          </>
        }
      />

      {/* Row 1: Faiz Bank Metal Card + 3 KPI stats */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <FaizMetalCard
            balance={money(current?.balance)}
            accountNumber={current?.accountNumber}
            type={current?.type ?? 'SAVINGS'}
            status={current?.status ?? 'ACTIVE'}
            visible={visible}
            onToggleVisible={() => setVisible((v) => !v)}
            className="h-full"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          <StatCard
            label="Credits (recent)"
            value={visible ? money(totalCredits) : '₹ ••••••'}
            hint={`${rows.filter((r) => r.direction === 'CREDIT').length} incoming`}
            icon={ArrowDownLeft}
            accent
          />
          <StatCard
            label="Debits (recent)"
            value={visible ? money(totalDebits) : '₹ ••••••'}
            hint={`${rows.filter((r) => r.direction === 'DEBIT').length} outgoing`}
            icon={ArrowUpRight}
          />
          <StatCard
            label="Net flow"
            value={visible ? `${netFlow >= 0 ? '+' : '−'}${money(Math.abs(netFlow))}` : '₹ ••••••'}
            hint={`${accountList.length} ${accountList.length === 1 ? 'account' : 'accounts'} linked`}
            icon={Wallet}
            accent={netFlow >= 0}
          />
        </div>
      </div>

      {/* Row 2: Move Money Desk + Cashflow Chart */}
      <div className="grid items-start gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MoveMoneyDesk
            account={active}
            onDone={async () => {
              await Promise.all([accounts.refetch(), transactions.refetch()])
            }}
          />
        </div>

        <section className={`${panel} lg:col-span-7`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
            <div>
              <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                Daily cashflow
              </h2>
              <p className="text-[12px] text-[#5a635e] dark:text-[#8f9c96]">
                Credits vs debits across your latest {rows.length} entries
              </p>
            </div>
            <div className="flex items-center gap-4 font-mono text-[11px] text-[#5a635e] dark:text-[#929e98]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-[#0e6245] dark:bg-[#22a87b]" />
                Credits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-[#b8944a] dark:bg-[#c8a96a]" />
                Debits
              </span>
            </div>
          </div>
          <div className="p-5">
            <CashflowChart rows={rows} />
          </div>
        </section>
      </div>

      {/* Row 3: Inline filterable recent activity table */}
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e4e0] px-5 py-3.5 dark:border-[#232b28]">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
              Recent activity
            </h2>
            <div className="flex gap-1 rounded-lg bg-[#f1f3ef] p-0.5 dark:bg-[#181f1c]">
              {['ALL', 'CREDIT', 'DEBIT'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirFilter(d)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                    dirFilter === d
                      ? 'bg-white text-[#0f1714] shadow-sm dark:bg-[#0d1210] dark:text-white'
                      : 'text-[#626c66] hover:text-[#0f1714] dark:text-[#8c9992]'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <label className="relative block w-full sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7c8680]"
            />
            <input
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search ref or description…"
              className={`${field} !py-2 pl-9 text-[12.5px]`}
            />
          </label>
        </div>

        {!filteredRows.length ? (
          <Empty
            title="No matching activity"
            text="Try clearing the filter or post a transaction using Move money."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e2e4e0] bg-[#fafbf9] font-mono text-[10px] uppercase tracking-wider text-[#6c7570] dark:border-[#232b28] dark:bg-[#151c19] dark:text-[#86938c]">
                  <th className="px-5 py-2.5 font-medium">Transaction</th>
                  <th className="px-3 py-2.5 font-medium">Reference</th>
                  <th className="px-3 py-2.5 font-medium">When</th>
                  <th className="px-5 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
                {filteredRows.slice(0, 8).map((r) => (
                  <tr
                    key={r.reference}
                    onClick={() => setSelectedRef(r.reference)}
                    className="cursor-pointer transition-colors hover:bg-[#f7f8f6] dark:hover:bg-[#171f1c]"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <TxIcon type={r.type} direction={r.direction} />
                        <div>
                          <p className="font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                            {r.description || r.type.replaceAll('_', ' ')}
                          </p>
                          <p className="font-mono text-[10.5px] text-[#7a847e]">
                            {r.type.replaceAll('_', ' ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12px] text-[#5a635e] dark:text-[#929e98]">
                      {r.reference}
                    </td>
                    <td className="px-3 py-3 text-[12px] text-[#6c7570] dark:text-[#86938c]">
                      {relativeTime(r.createdAt)}
                    </td>
                    <td
                      className={`tabular px-5 py-3 text-right font-mono font-semibold ${
                        r.direction === 'CREDIT'
                          ? 'text-[#0e6245] dark:text-[#3cd09d]'
                          : 'text-[#0f1714] dark:text-[#e8ecea]'
                      }`}
                    >
                      {r.direction === 'CREDIT' ? '+' : '−'}
                      {money(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <TransactionDrawer
        open={!!selectedRef}
        onClose={() => setSelectedRef('')}
        account={active}
        reference={selectedRef}
      />
    </div>
  )
}

const DEFAULT_FILTERS = {
  type: '',
  direction: '',
  minAmount: '',
  maxAmount: '',
  from: '',
  to: '',
  sort: 'createdAt',
  order: 'desc',
  page: 0,
}

function Transactions() {
  const notify = useToast()
  const accounts = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => (await api.get('/accounts')).data,
  })
  const [accountNumber, setAccountNumber] = useState('')
  const [selected, setSelected] = useState('')
  const [exporting, setExporting] = useState('')
  const [filters, setFilters] = useState(DEFAULT_FILTERS)

  const active = accountNumber || accounts.data?.[0]?.accountNumber || ''
  const params = { accountNumber: active, ...filters, size: 20 }
  Object.keys(params).forEach((k) => params[k] === '' && delete params[k])

  const rows = useQuery({
    queryKey: ['transactions', params],
    enabled: !!active,
    queryFn: async () => (await api.get('/transactions/search', { params })).data,
  })

  const hasActiveFilters = Object.entries(filters).some(
    ([k, v]) => !['sort', 'order', 'page'].includes(k) && v !== '',
  )

  async function exportFile(format) {
    if (!active) return
    setExporting(format)
    try {
      const response = await api.get(`/statements/${format}`, {
        params: { ...params, page: undefined, size: undefined },
        responseType: 'blob',
      })
      download(response.data, `faiz-bank-statement-${active}.${format}`)
      notify(`Exported ${format.toUpperCase()} statement.`, 'success')
    } catch (e) {
      notify(errorText(e), 'error')
    } finally {
      setExporting('')
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle
        title="Transactions"
        subtitle="Filter, inspect receipts, and download verified Faiz Bank statements."
        action={
          <>
            <button
              type="button"
              className={secondary}
              disabled={!active || exporting === 'csv'}
              onClick={() => exportFile('csv')}
            >
              <Download size={14} /> {exporting === 'csv' ? 'Exporting…' : 'Export CSV'}
            </button>
            <button
              type="button"
              className={button}
              disabled={!active || exporting === 'pdf'}
              onClick={() => exportFile('pdf')}
            >
              <FileDown size={14} /> {exporting === 'pdf' ? 'Exporting…' : 'Export PDF'}
            </button>
          </>
        }
      />

      <section className={panel}>
        <div className="grid gap-2.5 border-b border-[#e2e4e0] bg-[#fafbf9] p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#232b28] dark:bg-[#151c19]">
          <select
            className={field}
            value={active}
            onChange={(e) => setAccountNumber(e.target.value)}
            aria-label="Account"
          >
            {(accounts.data ?? []).map((a) => (
              <option key={a.accountNumber} value={a.accountNumber}>
                {a.type} · {a.accountNumber}
              </option>
            ))}
          </select>

          <select
            className={field}
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value, page: 0 })}
          >
            <option value="">All types</option>
            {['DEPOSIT', 'WITHDRAWAL', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT', 'REVERSAL'].map(
              (t) => (
                <option key={t} value={t}>
                  {t.replaceAll('_', ' ')}
                </option>
              ),
            )}
          </select>

          <select
            className={field}
            value={filters.direction}
            onChange={(e) => setFilters({ ...filters, direction: e.target.value, page: 0 })}
          >
            <option value="">All directions</option>
            <option value="CREDIT">Credit (+)</option>
            <option value="DEBIT">Debit (−)</option>
          </select>

          <select
            className={field}
            value={`${filters.sort}:${filters.order}`}
            onChange={(e) => {
              const [sort, order] = e.target.value.split(':')
              setFilters({ ...filters, sort, order, page: 0 })
            }}
          >
            <option value="createdAt:desc">Newest first</option>
            <option value="createdAt:asc">Oldest first</option>
            <option value="amount:desc">Largest amount</option>
            <option value="amount:asc">Smallest amount</option>
          </select>

          <input
            type="date"
            aria-label="From date"
            className={field}
            value={filters.from}
            onChange={(e) => setFilters({ ...filters, from: e.target.value, page: 0 })}
          />
          <input
            type="date"
            aria-label="To date"
            className={field}
            value={filters.to}
            onChange={(e) => setFilters({ ...filters, to: e.target.value, page: 0 })}
          />
          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Min amount (₹)"
            className={`${field} tabular`}
            value={filters.minAmount}
            onChange={(e) => setFilters({ ...filters, minAmount: e.target.value, page: 0 })}
          />
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Max amount (₹)"
              className={`${field} tabular`}
              value={filters.maxAmount}
              onChange={(e) => setFilters({ ...filters, maxAmount: e.target.value, page: 0 })}
            />
            {hasActiveFilters && (
              <button
                type="button"
                title="Reset filters"
                onClick={() => setFilters(DEFAULT_FILTERS)}
                className={`${secondary} shrink-0 !px-3`}
              >
                <RotateCcw size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          {rows.isLoading ? (
            <div className="space-y-2.5 p-5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : rows.error ? (
            <div className="p-5">
              <AlertBanner tone="error">{errorText(rows.error)}</AlertBanner>
            </div>
          ) : !rows.data?.items.length ? (
            <Empty
              icon={Search}
              title="No matching transactions"
              text="Adjust your filters to see more ledger entries."
              action={
                hasActiveFilters && (
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                  >
                    Reset filters
                  </button>
                )
              }
            />
          ) : (
            <table className="w-full min-w-[780px] text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#e2e4e0] font-mono text-[10px] uppercase tracking-wider text-[#6c7570] dark:border-[#232b28] dark:text-[#86938c]">
                  <th className="px-5 py-3 font-medium">Transaction</th>
                  <th className="px-3 py-3 font-medium">Direction</th>
                  <th className="px-3 py-3 font-medium">Posted</th>
                  <th className="px-3 py-3 font-medium">Reference</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Balance after</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
                {rows.data.items.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelected(r.reference)}
                    className="cursor-pointer transition-colors hover:bg-[#f7f8f6] dark:hover:bg-[#171f1c]"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <TxIcon type={r.type} direction={r.direction} size={14} />
                        <span className="font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                          {r.type.replaceAll('_', ' ')}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={r.direction} />
                    </td>
                    <td className="px-3 py-3 text-[12px] text-[#5a635e] dark:text-[#929e98]">
                      {stamp(r.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-[12px] text-[#0f1714] dark:text-[#e4e8e6]">
                        {r.reference}
                        <CopyButton value={r.reference} label="Copy reference" iconSize={12} />
                      </span>
                    </td>
                    <td
                      className={`tabular px-3 py-3 text-right font-mono font-semibold ${
                        r.direction === 'CREDIT'
                          ? 'text-[#0e6245] dark:text-[#3cd09d]'
                          : 'text-[#0f1714] dark:text-[#e8ecea]'
                      }`}
                    >
                      {r.direction === 'CREDIT' ? '+' : '−'}
                      {money(r.amount)}
                    </td>
                    <td className="tabular px-5 py-3 text-right font-mono text-[#5a635e] dark:text-[#929e98]">
                      {money(r.balanceAfter)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <Pagination
          page={filters.page}
          hasNext={!!rows.data?.hasNext}
          onPage={(page) => setFilters({ ...filters, page })}
        />
      </section>

      <TransactionDrawer
        open={!!selected}
        onClose={() => setSelected('')}
        account={active}
        reference={selected}
      />
    </div>
  )
}

function Notifications() {
  const cache = useQueryClient()
  const notify = useToast()
  const [filter, setFilter] = useState('all')
  const [markingAll, setMarkingAll] = useState(false)

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data,
  })
  const read = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const items = query.data ?? []
  const unread = items.filter((n) => !n.read)
  const visible = filter === 'unread' ? unread : items

  async function markAllRead() {
    if (!unread.length) return
    setMarkingAll(true)
    try {
      await Promise.all(unread.map((n) => api.patch(`/notifications/${n.id}/read`)))
      await cache.invalidateQueries({ queryKey: ['notifications'] })
      notify('All notifications marked read.', 'success')
    } catch (e) {
      notify(errorText(e), 'error')
    } finally {
      setMarkingAll(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageTitle
        title="Notifications"
        subtitle="Real-time alerts from your Faiz Bank accounts."
        action={
          unread.length > 0 && (
            <button type="button" className={secondary} disabled={markingAll} onClick={markAllRead}>
              <CheckCheck size={14} /> Mark all read ({unread.length})
            </button>
          )
        }
      />

      <section className={panel}>
        <div className="flex gap-1 border-b border-[#e2e4e0] px-5 py-3 dark:border-[#232b28]">
          {[
            ['all', `All (${items.length})`],
            ['unread', `Unread (${unread.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg px-3 py-1 font-mono text-[11px] font-semibold transition ${
                filter === key
                  ? 'bg-[#0f1714] text-[#f4f3ee] dark:bg-[#22a87b] dark:text-[#08120e]'
                  : 'text-[#5a635e] hover:bg-[#eff1ed] dark:text-[#929e98]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {query.isLoading ? (
          <div className="space-y-2.5 p-5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : query.error ? (
          <div className="p-5">
            <AlertBanner tone="error">{errorText(query.error)}</AlertBanner>
          </div>
        ) : !visible.length ? (
          <Empty
            icon={Bell}
            title={filter === 'unread' ? 'No unread alerts' : 'You’re all caught up'}
            text="Updates from your account activity will appear here."
          />
        ) : (
          <div className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex items-start gap-3.5 px-5 py-4 ${
                  n.read ? '' : 'bg-[#f4faf7] dark:bg-[#0f1d18]'
                }`}
              >
                <span
                  className={`mt-1.5 size-2 shrink-0 rounded-full ${
                    n.read ? 'bg-[#cfd4d0] dark:bg-[#333d38]' : 'bg-[#0e6245] dark:bg-[#22a87b]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[13.5px] leading-snug ${
                      n.read
                        ? 'text-[#4c5651] dark:text-[#9aa7a0]'
                        : 'font-semibold text-[#0f1714] dark:text-white'
                    }`}
                  >
                    {n.message}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#7a847e]">
                    {relativeTime(n.createdAt)} · {stamp(n.createdAt)}
                  </p>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    disabled={read.isPending}
                    onClick={() => read.mutate(n.id)}
                    className={`${secondary} !px-2.5 !py-1.5 text-[11.5px]`}
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default function CustomerPages({ page }) {
  if (page === 'dashboard') return <Dashboard />
  if (page === 'transactions') return <Transactions />
  if (page === 'profile') return <Profile />
  return <Notifications />
}
