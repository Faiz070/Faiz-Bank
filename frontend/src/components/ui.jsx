import { forwardRef, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CornerDownLeft,
  Eye,
  EyeOff,
  Info,
  Moon,
  RefreshCcw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/* Design tokens — Faiz Bank (Obsidian · Forest Emerald · Brushed Gold)       */
/* -------------------------------------------------------------------------- */

export const card =
  'rounded-xl border border-[#e2e4e0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,20,0.03),0_8px_24px_-16px_rgba(15,23,20,0.08)] dark:border-[#232b28] dark:bg-[#121715] dark:shadow-[0_1px_0_rgba(255,255,255,0.025)_inset,0_14px_30px_-20px_rgba(0,0,0,0.65)]'

export const panel =
  'rounded-xl border border-[#e2e4e0] bg-white shadow-[0_1px_2px_rgba(15,23,20,0.03),0_8px_24px_-16px_rgba(15,23,20,0.07)] dark:border-[#232b28] dark:bg-[#121715] dark:shadow-[0_1px_0_rgba(255,255,255,0.025)_inset,0_14px_30px_-20px_rgba(0,0,0,0.6)]'

export const button =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#0f1714] px-4 py-2.5 text-[13px] font-semibold text-[#f6f5f0] shadow-sm transition-all hover:bg-[#1c2924] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#f4f3ee] dark:text-[#0f1714] dark:hover:bg-[#e5e3db]'

export const accentButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#0e6245] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-[#0b5038] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#1d946b] dark:hover:bg-[#187e5b]'

export const secondary =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-[#d6d9d4] bg-white px-3.5 py-2.5 text-[13px] font-semibold text-[#18221e] shadow-[0_1px_2px_rgba(15,23,20,0.03)] transition-all hover:border-[#b7bdb7] hover:bg-[#f6f7f5] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#2c3531] dark:bg-[#161c1a] dark:text-[#e9ece9] dark:hover:border-[#3c4843] dark:hover:bg-[#1d2522]'

export const ghost =
  'inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[#4c5651] transition-colors hover:bg-[#eceee9] hover:text-[#0f1714] disabled:opacity-40 dark:text-[#98a49e] dark:hover:bg-[#1c2320] dark:hover:text-[#f4f3ee]'

export const danger =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#b42318] px-4 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-[#912018] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45'

export const field =
  'w-full rounded-lg border border-[#d6d9d4] bg-white px-3.5 py-2.5 text-[13.5px] text-[#0f1714] placeholder:text-[#8c9690] outline-none transition-all focus:border-[#0e6245] focus:ring-3 focus:ring-[#0e6245]/12 dark:border-[#2b3430] dark:bg-[#0d1110] dark:text-[#f4f3ee] dark:placeholder:text-[#5d6862] dark:focus:border-[#22a87b] dark:focus:ring-[#22a87b]/18'

export const title =
  'font-display text-2xl font-bold tracking-[-0.025em] text-[#0f1714] sm:text-[26px] dark:text-[#f4f3ee]'

/* -------------------------------------------------------------------------- */
/* Formatters                                                                 */
/* -------------------------------------------------------------------------- */

export const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0))

export const stamp = (value) =>
  value
    ? new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : '—'

export const shortDate = (value) =>
  value
    ? new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
      }).format(new Date(value))
    : '—'

export const relativeTime = (value) => {
  if (!value) return '—'
  const diff = Date.now() - new Date(value).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(
    new Date(value),
  )
}

export const formatAccountNumber = (num) => {
  if (!num) return '—'
  return String(num).replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim()
}

export const initialsOf = (name) => {
  if (!name) return 'FB'
  const parts = String(name).trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')).toUpperCase() || 'FB'
}

export const errorText = (e) =>
  Object.values(e?.response?.data?.fieldErrors ?? {})[0] ??
  e?.response?.data?.message ??
  'Request failed. Please try again.'

export const passwordScore = (pw = '') => {
  let score = 0
  if (pw.length >= 12) score++
  if (pw.length >= 16) score++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++
  if (/\d/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return Math.min(4, score)
}

/* -------------------------------------------------------------------------- */
/* Signature Faiz Bank Logo                                                   */
/* -------------------------------------------------------------------------- */

export function FaizLogoMark({ size = 36, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="15" fill="#0F1714" />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="12.5"
        stroke="#C8A96A"
        strokeOpacity="0.6"
        strokeWidth="1.5"
      />
      <path d="M19 16H46V24H28V30H42V37.5H28V49H19V16Z" fill="#F6F5F0" />
      <path d="M36 42L46 32V49H36V42Z" fill="#C8A96A" />
    </svg>
  )
}

export function BrandLogo({ size = 34, compact = false, dark = false, subtitle = '' }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <FaizLogoMark size={size} className="shadow-sm" />
      {!compact && (
        <span className="leading-none">
          <strong
            className={`font-display block text-[15.5px] font-bold tracking-[-0.02em] ${
              dark ? 'text-[#f6f5f0]' : 'text-[#0f1714] dark:text-[#f4f3ee]'
            }`}
          >
            Faiz <span className={dark ? 'text-[#d4b577]' : 'text-[#9e7c37] dark:text-[#d4b577]'}>Bank</span>
          </strong>
          {subtitle && (
            <small
              className={`mt-0.5 block font-mono text-[9.5px] uppercase tracking-[0.16em] ${
                dark ? 'text-[#8e9b94]' : 'text-[#6c7570] dark:text-[#828e88]'
              }`}
            >
              {subtitle}
            </small>
          )}
        </span>
      )}
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Virtual Faiz Bank Obsidian Metal Card                                      */
/* -------------------------------------------------------------------------- */

export function FaizMetalCard({
  balance,
  accountNumber,
  type = 'SAVINGS',
  status = 'ACTIVE',
  visible = true,
  onToggleVisible,
  copyable = true,
  className = '',
}) {
  return (
    <div
      className={`faiz-metal-card relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#2a3832] p-6 text-[#f6f5f0] shadow-[0_20px_50px_-24px_rgba(10,20,16,0.72)] ${className}`}
    >
      {/* Top row: brand crest + contactless & visibility toggle */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FaizLogoMark size={30} />
          <div className="leading-tight">
            <span className="font-display block text-[13px] font-bold tracking-[-0.01em] text-[#f6f5f0]">
              Faiz <span className="text-[#d4b577]">Bank</span>
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-[#9eb0a7]">
              {type} · METAL
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Contactless icon */}
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            className="text-[#c8a96a]/80"
            aria-hidden="true"
          >
            <path d="M8.5 15.5a5 5 0 0 1 0-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M12 18a8.5 8.5 0 0 1 0-12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M15.5 20.5a12 12 0 0 1 0-17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {onToggleVisible && (
            <button
              type="button"
              onClick={onToggleVisible}
              aria-label="Toggle balance"
              className="grid size-8 place-items-center rounded-lg border border-white/15 bg-white/8 text-[#f6f5f0] transition hover:bg-white/16"
            >
              {visible ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          )}
        </div>
      </div>

      {/* Middle row: brushed-gold EMV chip + balance */}
      <div className="relative z-10 my-7 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9db0a7]">
            Available balance
          </p>
          <p className="tabular font-display mt-1.5 text-3xl font-bold tracking-[-0.03em] text-white sm:text-[34px]">
            {visible ? balance : '₹ ••••••••'}
          </p>
        </div>

        {/* Realistic metallic chip */}
        <svg width="42" height="30" viewBox="0 0 42 30" fill="none" className="shrink-0 opacity-90" aria-hidden="true">
          <defs>
            <linearGradient id="faizChipGold" x1="0" y1="0" x2="42" y2="30">
              <stop offset="0%" stopColor="#e5cfa0" />
              <stop offset="50%" stopColor="#c8a96a" />
              <stop offset="100%" stopColor="#9f7f3e" />
            </linearGradient>
          </defs>
          <rect x="0.75" y="0.75" width="40.5" height="28.5" rx="5.25" fill="url(#faizChipGold)" stroke="#6d5627" strokeWidth="1" />
          <path d="M1 10.5H15M27 10.5H41M1 19.5H15M27 19.5H41M15 1V29M27 1V29" stroke="#6d5627" strokeOpacity="0.6" strokeWidth="1" />
        </svg>
      </div>

      {/* Bottom row: account number + status */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 border-t border-white/10 pt-3.5">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#93a69c]">
            Account number
          </p>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span className="font-mono text-[13.5px] font-medium tracking-[0.1em] text-[#f6f5f0]">
              {formatAccountNumber(accountNumber)}
            </span>
            {copyable && accountNumber && (
              <CopyButton
                value={accountNumber}
                label="Copy account number"
                className="text-[#c8a96a] hover:bg-white/10 hover:text-white dark:hover:bg-white/10"
                iconSize={13}
              />
            )}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2f6f55] bg-[#0e6245]/35 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#9be7c7]">
          <span className="size-1.5 rounded-full bg-[#3cd09d]" />
          {status}
        </span>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Layout helpers                                                             */
/* -------------------------------------------------------------------------- */

export function PageTitle({ title: label, subtitle, action, meta }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#e2e4e0] pb-4 dark:border-[#232b28]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className={title}>{label}</h1>
          {meta}
        </div>
        {subtitle && (
          <p className="mt-1 text-[13.5px] text-[#5a635e] dark:text-[#929e98]">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = 'h-16' }) {
  return <div aria-label="Loading" className={`skeleton-shimmer rounded-xl ${className}`} />
}

export function Empty({
  icon: Icon = Activity,
  title: heading = 'Nothing here yet',
  text = 'There are no records for this view right now.',
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
      <span className="mb-3 grid size-11 place-items-center rounded-xl border border-[#e2e4e0] bg-[#f6f7f5] text-[#5a635e] dark:border-[#26302c] dark:bg-[#171e1b] dark:text-[#929e98]">
        <Icon size={19} />
      </span>
      <h3 className="font-display text-sm font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
        {heading}
      </h3>
      <p className="mt-1 max-w-xs text-[12.5px] text-[#5a635e] dark:text-[#929e98]">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Badges & transaction icons                                                 */
/* -------------------------------------------------------------------------- */

const STATUS_STYLES = {
  ACTIVE:
    'text-[#0b5038] bg-[#eaf5f0] border-[#c2e2d5] dark:text-[#66d9b0] dark:bg-[#0e221b] dark:border-[#1c4335]',
  FROZEN:
    'text-[#075985] bg-[#f0f8fc] border-[#bfe2f5] dark:text-[#7dd3fc] dark:bg-[#0c1f29] dark:border-[#173a4d]',
  BLOCKED:
    'text-[#912018] bg-[#fef3f2] border-[#fecdca] dark:text-[#fca5a5] dark:bg-[#2a1212] dark:border-[#4d201e]',
  CLOSED:
    'text-[#4c5651] bg-[#f2f3f1] border-[#dde0db] dark:text-[#9ca8a2] dark:bg-[#1a201d] dark:border-[#2b3430]',
  CREDIT:
    'text-[#0b5038] bg-[#eaf5f0] border-[#c2e2d5] dark:text-[#66d9b0] dark:bg-[#0e221b] dark:border-[#1c4335]',
  DEBIT:
    'text-[#8c5a12] bg-[#fdf7ea] border-[#f0dfb8] dark:text-[#e5c176] dark:bg-[#241c0d] dark:border-[#453519]',
  REVERSAL:
    'text-[#912018] bg-[#fef3f2] border-[#fecdca] dark:text-[#fca5a5] dark:bg-[#2a1212] dark:border-[#4d201e]',
  ADJUSTMENT:
    'text-[#735619] bg-[#faf4e6] border-[#e7d4a7] dark:text-[#e0c280] dark:bg-[#221c0e] dark:border-[#40341a]',
  SAVINGS:
    'text-[#2a3832] bg-[#f2f4f2] border-[#d9deda] dark:text-[#ced6d2] dark:bg-[#19201d] dark:border-[#2a3430]',
  CURRENT:
    'text-[#2a3832] bg-[#f2f4f2] border-[#d9deda] dark:text-[#ced6d2] dark:bg-[#19201d] dark:border-[#2a3430]',
}

const DOT_COLORS = {
  ACTIVE: 'bg-[#0e6245] dark:bg-[#2bc491]',
  FROZEN: 'bg-[#0284c7]',
  BLOCKED: 'bg-[#d92d20]',
  CLOSED: 'bg-[#6c7570]',
}

export function StatusBadge({ status, dot = false, className = '' }) {
  const key = String(status ?? '').toUpperCase()
  const style =
    STATUS_STYLES[key] ??
    'text-[#2a3832] bg-[#f2f4f2] border-[#d9deda] dark:text-[#ced6d2] dark:bg-[#19201d] dark:border-[#2a3430]'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${style} ${className}`}
    >
      {dot && <span className={`size-1.5 rounded-full ${DOT_COLORS[key] ?? 'bg-[#6c7570]'}`} />}
      {String(status ?? '—').replaceAll('_', ' ')}
    </span>
  )
}

export function TxIcon({ type, direction, size = 15 }) {
  const upper = String(type ?? '').toUpperCase()
  let Icon = direction === 'CREDIT' ? ArrowDownLeft : ArrowUpRight
  let cls =
    direction === 'CREDIT'
      ? 'text-[#0e6245] bg-[#eaf5f0] border-[#cce6db] dark:text-[#5ed9af] dark:bg-[#10251e] dark:border-[#1c4033]'
      : 'text-[#444f49] bg-[#f2f3f1] border-[#dfe2dd] dark:text-[#b2bdb7] dark:bg-[#1a211e] dark:border-[#2a332f]'
  if (upper === 'REVERSAL') {
    Icon = RefreshCcw
    cls =
      'text-[#b42318] bg-[#fef3f2] border-[#fecdca] dark:text-[#fca5a5] dark:bg-[#2a1212] dark:border-[#4d201e]'
  } else if (upper === 'ADJUSTMENT') {
    Icon = SlidersHorizontal
    cls =
      'text-[#8c6419] bg-[#faf4e6] border-[#e7d4a7] dark:text-[#e0c280] dark:bg-[#221c0e] dark:border-[#40341a]'
  } else if (upper === 'TRANSFER_IN' || upper === 'TRANSFER_OUT') {
    Icon = ArrowLeftRight
  }
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-lg border ${cls}`}>
      <Icon size={size} />
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Utility controls                                                           */
/* -------------------------------------------------------------------------- */

export function CopyButton({ value, label = 'Copy', className = '', iconSize = 13 }) {
  const [copied, setCopied] = useState(false)
  async function handleCopy(e) {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(String(value))
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore clipboard denied */
    }
  }
  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied' : label}
      aria-label={copied ? 'Copied' : label}
      className={`inline-flex items-center justify-center rounded-md p-1 text-[#6c7570] transition-colors hover:bg-[#eceee9] hover:text-[#0f1714] dark:text-[#8b9891] dark:hover:bg-[#1f2824] dark:hover:text-white ${className}`}
    >
      {copied ? <Check size={iconSize} className="text-[#0e6245] dark:text-[#3cd09d]" /> : <Copy size={iconSize} />}
    </button>
  )
}

export function ThemeToggle({ theme, toggleTheme, showLabel = false, className = '' }) {
  return (
    <button
      type="button"
      aria-label="Toggle theme"
      onClick={toggleTheme}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#d6d9d4] bg-white px-2.5 py-2 text-[12.5px] font-medium text-[#222d28] transition-colors hover:bg-[#f4f5f2] dark:border-[#2a332f] dark:bg-[#161c1a] dark:text-[#dde2df] dark:hover:bg-[#1f2724] ${className}`}
    >
      {theme === 'dark' ? (
        <Sun size={15} className="text-[#d4b577]" />
      ) : (
        <Moon size={15} className="text-[#0f1714]" />
      )}
      {showLabel && <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>}
    </button>
  )
}

export function AlertBanner({ tone = 'info', children, className = '' }) {
  const styles = {
    info: 'border-[#d6d9d4] bg-[#f5f6f4] text-[#1d2723] dark:border-[#2b3430] dark:bg-[#171e1b] dark:text-[#e4e8e6]',
    success:
      'border-[#c2e2d5] bg-[#eaf5f0] text-[#0b4b35] dark:border-[#1c4335] dark:bg-[#0e221b] dark:text-[#7ee3be]',
    warning:
      'border-[#ecd9ac] bg-[#fcf6e8] text-[#7c5310] dark:border-[#473619] dark:bg-[#221a0d] dark:text-[#e6c47a]',
    error:
      'border-[#fecdca] bg-[#fef3f2] text-[#912018] dark:border-[#4d201e] dark:bg-[#261212] dark:text-[#fca5a5]',
  }
  const Icons = { info: Info, success: CheckCircle2, warning: AlertTriangle, error: AlertCircle }
  const Icon = Icons[tone] ?? Info
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-[13px] ${styles[tone]} ${className}`}
    >
      <Icon size={15} className="mt-0.5 shrink-0" />
      <span className="leading-snug">{children}</span>
    </div>
  )
}

export function StatCard({ label, value, hint, icon: Icon, accent = false }) {
  return (
    <div className={`${card} flex flex-col justify-between transition hover:-translate-y-0.5`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium text-[#5a635e] dark:text-[#8f9c96]">{label}</p>
        {Icon && (
          <span
            className={`grid size-8 shrink-0 place-items-center rounded-lg border ${
              accent
                ? 'border-[#c2e2d5] bg-[#eaf5f0] text-[#0e6245] dark:border-[#1e4637] dark:bg-[#10261e] dark:text-[#45cfa0]'
                : 'border-[#e2e4e0] bg-[#f5f6f4] text-[#4c5651] dark:border-[#26302c] dark:bg-[#181f1c] dark:text-[#98a49e]'
            }`}
          >
            <Icon size={15} />
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="tabular font-display text-[22px] font-bold tracking-[-0.025em] text-[#0f1714] dark:text-[#f4f3ee]">
          {value}
        </p>
        {hint && <p className="mt-1 text-[11.5px] text-[#6d7671] dark:text-[#7f8c86]">{hint}</p>}
      </div>
    </div>
  )
}

export function Pagination({ page, hasNext, onPage, label }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-[#e2e4e0] px-4 py-3 dark:border-[#232b28]">
      <span className="font-mono text-[11.5px] text-[#6c7570] dark:text-[#8b9891]">
        {label ?? `Page ${page + 1}`}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={`${secondary} !px-3 !py-1.5 text-[12px]`}
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={13} /> Previous
        </button>
        <button
          type="button"
          className={`${secondary} !px-3 !py-1.5 text-[12px]`}
          disabled={!hasNext}
          onClick={() => onPage(page + 1)}
        >
          Next <ChevronRight size={13} />
        </button>
      </div>
    </div>
  )
}

export const PasswordInput = forwardRef(function PasswordInput(
  { className = '', ...props },
  ref,
) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <input
        ref={ref}
        type={shown ? 'text' : 'password'}
        className={`${field} pr-10 ${className}`}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={shown ? 'Hide value' : 'Show value'}
        onClick={() => setShown((s) => !s)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#6c7570] hover:bg-[#eceee9] hover:text-[#0f1714] dark:hover:bg-[#1f2824] dark:hover:text-white"
      >
        {shown ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  )
})

export function PasswordStrength({ value = '' }) {
  const score = passwordScore(value)
  if (!value) return null
  const labels = ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong']
  const colors = ['bg-[#d92d20]', 'bg-[#c8a96a]', 'bg-[#b58d3d]', 'bg-[#0e6245]', 'bg-[#0e6245]']
  return (
    <div className="mt-2 flex items-center gap-2.5">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i < Math.max(1, score) ? colors[score] : 'bg-[#e2e4e0] dark:bg-[#232b28]'
            }`}
          />
        ))}
      </div>
      <span className="font-mono text-[10.5px] text-[#5a635e] dark:text-[#929e98]">
        {labels[score]}
      </span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Right-hand receipt Drawer                                                  */
/* -------------------------------------------------------------------------- */

export function Drawer({ open, onClose, title: heading, subtitle, children }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#080e0c]/50 backdrop-blur-[2px]"
          role="presentation"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={heading}
            className="flex h-full w-full max-w-md flex-col border-l border-[#e2e4e0] bg-white shadow-2xl dark:border-[#232b28] dark:bg-[#121715]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#e2e4e0] px-5 py-4 dark:border-[#232b28]">
              <div>
                <h2 className="font-display text-base font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                  {heading}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 font-mono text-[11px] text-[#5a635e] dark:text-[#929e98]">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1 text-[#6c7570] hover:bg-[#f0f1ee] hover:text-[#0f1714] dark:hover:bg-[#1d2522] dark:hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{children}</div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* -------------------------------------------------------------------------- */
/* Modals                                                                     */
/* -------------------------------------------------------------------------- */

export function Modal({ open, onClose, title: heading, subtitle, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 grid place-items-center bg-[#080e0c]/55 p-4 backdrop-blur-[2px]"
          role="presentation"
          onClick={onClose}
        >
          <motion.section
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-modal="true"
            aria-label={heading}
            className={`w-full ${widths[size]} rounded-2xl border border-[#d6d9d4] bg-white p-6 shadow-2xl dark:border-[#2a332f] dark:bg-[#121715]`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                  {heading}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-[12.5px] text-[#5a635e] dark:text-[#929e98]">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1 text-[#6c7570] hover:bg-[#f0f1ee] hover:text-[#0f1714] dark:hover:bg-[#1d2522] dark:hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            {children}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ReasonModal({
  open,
  onClose,
  title: heading,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  placeholder = 'Provide an audit reason…',
  busy = false,
  onConfirm,
}) {
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (open) {
      setReason('')
      setErr('')
    }
  }, [open])

  function submit(e) {
    e.preventDefault()
    if (!reason.trim()) {
      setErr('An audit reason is required.')
      return
    }
    onConfirm(reason.trim())
  }

  return (
    <Modal open={open} onClose={onClose} title={heading} subtitle={description} size="sm">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-[12.5px] font-semibold text-[#222d28] dark:text-[#dce2df]">
          Audit reason
          <textarea
            rows={3}
            maxLength={255}
            autoFocus
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setErr('')
            }}
            placeholder={placeholder}
            className={`${field} mt-1.5 resize-none`}
          />
          <div className="mt-1 flex justify-between font-mono text-[11px] text-[#7a847e]">
            <span className="text-[#b42318] dark:text-[#fca5a5]">{err}</span>
            <span>{reason.length}/255</span>
          </div>
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className={secondary} onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button
            type="submit"
            className={tone === 'danger' ? danger : accentButton}
            disabled={busy}
          >
            {busy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function ConfirmModal({
  open,
  onClose,
  title: heading,
  description,
  confirmLabel = 'Confirm',
  busy = false,
  onConfirm,
  children,
}) {
  return (
    <Modal open={open} onClose={onClose} title={heading} subtitle={description} size="sm">
      {children}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className={secondary} onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={accentButton} disabled={busy} onClick={onConfirm}>
          {busy ? 'Processing…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

/* -------------------------------------------------------------------------- */
/* Command Palette (Ctrl/Cmd + K)                                             */
/* -------------------------------------------------------------------------- */

export function CommandPalette({ open, onClose, actions }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return actions
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.keywords ?? '').toLowerCase().includes(q),
    )
  }, [actions, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setIndex(0)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [open])

  useEffect(() => {
    setIndex(0)
  }, [query])

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndex((i) => Math.min(filtered.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndex((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && filtered[index]) {
      e.preventDefault()
      filtered[index].run()
      onClose()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-[#080e0c]/55 px-4 pt-[14vh] backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.14 }}
            role="dialog"
            aria-modal="true"
            aria-label="Quick navigation"
            className="w-full max-w-lg overflow-hidden rounded-xl border border-[#d6d9d4] bg-white shadow-2xl dark:border-[#2a332f] dark:bg-[#121715]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[#e2e4e0] px-4 py-3 dark:border-[#232b28]">
              <Search size={15} className="text-[#6c7570]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Jump to a Faiz Bank page or action…"
                className="flex-1 bg-transparent text-[13.5px] text-[#0f1714] placeholder:text-[#848e88] outline-none dark:text-[#f4f3ee]"
              />
              <kbd className="rounded border border-[#d6d9d4] px-1.5 py-0.5 font-mono text-[10px] text-[#6c7570] dark:border-[#2c3531] dark:text-[#8b9891]">
                ESC
              </kbd>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {!filtered.length ? (
                <p className="py-8 text-center text-[12.5px] text-[#6c7570]">No matching commands</p>
              ) : (
                filtered.map((item, i) => {
                  const Icon = item.icon
                  const active = i === index
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setIndex(i)}
                      onClick={() => {
                        item.run()
                        onClose()
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                        active
                          ? 'bg-[#eff2ee] text-[#0f1714] dark:bg-[#1c2421] dark:text-white'
                          : 'text-[#3c4641] dark:text-[#bac4bf]'
                      }`}
                    >
                      <Icon size={15} className={active ? 'text-[#0e6245] dark:text-[#3cd09d]' : 'text-[#7c8680]'} />
                      <span className="flex-1 font-medium">{item.label}</span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#7c8680]">
                        {item.group}
                      </span>
                      {active && <CornerDownLeft size={12} className="text-[#7c8680]" />}
                    </button>
                  )
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* -------------------------------------------------------------------------- */
/* Toast stack                                                                */
/* -------------------------------------------------------------------------- */

export function ToastStack({ toasts, dismiss }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const border =
            t.tone === 'success'
              ? 'border-[#0e6245] dark:border-[#22a87b]'
              : t.tone === 'error'
                ? 'border-[#b42318] dark:border-[#e5484d]'
                : 'border-[#c8a96a]'
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info
          const iconColor =
            t.tone === 'success'
              ? 'text-[#0e6245] dark:text-[#3cd09d]'
              : t.tone === 'error'
                ? 'text-[#b42318] dark:text-[#fca5a5]'
                : 'text-[#9e7c37] dark:text-[#d4b577]'
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.97 }}
              transition={{ duration: 0.16 }}
              className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border border-l-[3px] bg-white px-3.5 py-3 text-[12.5px] shadow-xl dark:bg-[#161c1a] ${border}`}
            >
              <Icon size={15} className={`mt-0.5 shrink-0 ${iconColor}`} />
              <p className="flex-1 leading-snug text-[#0f1714] dark:text-[#f4f3ee]">{t.message}</p>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(t.id)}
                className="text-[#7c8680] hover:text-[#0f1714] dark:hover:text-white"
              >
                <X size={14} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
