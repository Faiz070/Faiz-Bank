import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { QueryClientContext, useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  Home,
  Lock,
  LogOut,
  Menu,
  Moon,
  Scale,
  Search,
  ShieldCheck,
  Sun,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { api, refresh, setToken } from './api/client'
import {
  BrandLogo,
  CommandPalette,
  Empty,
  FaizMetalCard,
  PageTitle,
  Skeleton,
  ThemeToggle,
  ToastStack,
  accentButton,
  button,
  card,
  field,
  secondary,
  title,
} from './components/ui'

const AuthPage = lazy(() => import('./AuthPage'))
const CustomerPages = lazy(() => import('./CustomerPages'))
const AdminPages = lazy(() => import('./AdminPages'))

const Session = createContext(null)
export const useSession = () => useContext(Session)
export const useToast = () => useContext(Session)?.notify ?? (() => {})
export { card, button, secondary, field, title, PageTitle, Skeleton, Empty }

const customerNav = [
  ['Overview', '/dashboard', Home],
  ['Transactions', '/transactions', ArrowLeftRight],
  ['Notifications', '/notifications', Bell],
  ['Profile', '/profile', UserRound],
]

const adminNav = [
  ['Overview', '/admin', Home],
  ['Customers', '/admin/customers', Users],
  ['Transactions', '/admin/transactions', ArrowLeftRight],
  ['Reconciliation', '/admin/reconciliation', Scale],
  ['Audit log', '/admin/audit', Activity],
]

const ROUTE_LABELS = {
  '/dashboard': 'Overview',
  '/transactions': 'Transactions',
  '/notifications': 'Notifications',
  '/profile': 'Profile',
  '/admin': 'Overview',
  '/admin/customers': 'Customers',
  '/admin/transactions': 'Transactions',
  '/admin/reconciliation': 'Reconciliation',
  '/admin/audit': 'Audit log',
}

function Protected({ roles, children }) {
  const session = useSession()
  if (session.loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 p-6">
        <Skeleton className="h-10 w-56" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-48 lg:col-span-2" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }
  if (!session.roles) {
    return <Navigate to="/login" replace state={{ from: window.location.pathname }} />
  }
  if (!session.roles.includes(roles)) {
    return <Navigate to={session.roles.includes('ROLE_ADMIN') ? '/admin' : '/dashboard'} replace />
  }
  return children ?? <Outlet />
}

function SidebarContent({ roles, unreadCount, logout, onNavigate, onOpenPalette }) {
  const isAdmin = roles.includes('ROLE_ADMIN')
  const links = isAdmin ? adminNav : customerNav

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[#e2e4e0] px-4 dark:border-[#232b28]">
        <Link to={isAdmin ? '/admin' : '/dashboard'} onClick={onNavigate}>
          <BrandLogo size={32} subtitle={isAdmin ? 'Admin Ops' : 'Digital'} />
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <button
          type="button"
          onClick={() => {
            onNavigate?.()
            onOpenPalette?.()
          }}
          className="mb-5 flex w-full items-center gap-2 rounded-lg border border-[#dce0da] bg-[#f6f7f5] px-3 py-2 text-[12.5px] text-[#5a635e] transition hover:border-[#b9c1bc] hover:text-[#0f1714] dark:border-[#252f2b] dark:bg-[#161d1a] dark:text-[#8c9992] dark:hover:border-[#36443e] dark:hover:text-white"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Quick jump</span>
          <kbd className="rounded border border-[#d6d9d4] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5a635e] dark:border-[#2c3632] dark:bg-[#0f1412] dark:text-[#929e98]">
            ⌘K
          </kbd>
        </button>

        <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7a847e]">
          {isAdmin ? 'Operations' : 'Banking'}
        </p>

        <nav className="space-y-1">
          {links.map(([label, to, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group relative flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#0f1714] text-[#f6f5f0] shadow-sm dark:bg-[#1c2823] dark:text-white'
                    : 'text-[#4c5651] hover:bg-[#eff1ed] hover:text-[#0f1714] dark:text-[#97a49d] dark:hover:bg-[#18201d] dark:hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#c8a96a]" />
                  )}
                  <Icon
                    size={16}
                    className={isActive ? 'text-[#d4b577]' : 'text-[#7b8680] group-hover:text-[#0f1714] dark:group-hover:text-white'}
                  />
                  <span className="flex-1 truncate">{label}</span>
                  {to === '/notifications' && unreadCount > 0 && (
                    <span
                      className={`tabular rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none ${
                        isActive
                          ? 'bg-[#c8a96a] text-[#0f1714]'
                          : 'bg-[#0e6245] text-white'
                      }`}
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#e2e4e0] p-3 dark:border-[#232b28]">
        <div className="rounded-xl border border-[#e2e4e0] bg-[#f7f8f5] p-3.5 dark:border-[#252f2b] dark:bg-[#161c1a]">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
            <ShieldCheck size={14} className="text-[#0e6245] dark:text-[#3cd09d]" />
            Protected Sandbox
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[#5a635e] dark:text-[#8f9c96]">
            Simulated balances backed by double-entry journals. No real funds are involved.
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#4c5651] transition-colors hover:bg-[#fef3f2] hover:text-[#b42318] dark:text-[#98a49e] dark:hover:bg-[#2a1212] dark:hover:text-[#fca5a5]"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
    </div>
  )
}

function Shell() {
  const { roles, logout, theme, toggleTheme } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const isAdmin = roles.includes('ROLE_ADMIN')
  const nav = isAdmin ? adminNav : customerNav

  const notifications = useQuery({
    queryKey: ['notifications'],
    enabled: !isAdmin,
    queryFn: async () => (await api.get('/notifications')).data,
    staleTime: 30_000,
  })
  const unreadCount = !isAdmin
    ? (notifications.data ?? []).filter((n) => !n.read).length
    : 0

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const paletteActions = useMemo(
    () => [
      ...nav.map(([label, to, Icon]) => ({
        id: `nav-${to}`,
        label: `Go to ${label}`,
        group: 'Navigate',
        icon: Icon,
        keywords: label.toLowerCase(),
        run: () => navigate(to),
      })),
      {
        id: 'toggle-theme',
        label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        group: 'Appearance',
        icon: theme === 'dark' ? Sun : Moon,
        keywords: 'dark light mode theme',
        run: toggleTheme,
      },
      {
        id: 'sign-out',
        label: 'Sign out',
        group: 'Session',
        icon: LogOut,
        keywords: 'logout exit',
        run: logout,
      },
    ],
    [nav, navigate, theme, toggleTheme, logout],
  )

  const currentLabel = ROUTE_LABELS[location.pathname] ?? (isAdmin ? 'Admin' : 'Dashboard')

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-[#e2e4e0] bg-white dark:border-[#232b28] dark:bg-[#101513] lg:block">
        <SidebarContent
          roles={roles}
          unreadCount={unreadCount}
          logout={logout}
          onOpenPalette={() => setPaletteOpen(true)}
        />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#080e0c]/50 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-full w-72 max-w-[85vw] border-r border-[#e2e4e0] bg-white shadow-2xl dark:border-[#232b28] dark:bg-[#101513]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-lg p-1.5 text-[#6c7570] hover:bg-[#eff1ed] dark:hover:bg-[#1d2522]"
              >
                <X size={17} />
              </button>
              <SidebarContent
                roles={roles}
                unreadCount={unreadCount}
                logout={logout}
                onNavigate={() => setMobileOpen(false)}
                onOpenPalette={() => setPaletteOpen(true)}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#e2e4e0] bg-white/90 px-4 backdrop-blur-md dark:border-[#232b28] dark:bg-[#0e1311]/90 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#d6d9d4] bg-white p-2 text-[#222d28] lg:hidden dark:border-[#2a332f] dark:bg-[#161c1a] dark:text-[#dde2df]"
            >
              <Menu size={17} />
            </button>
            <div className="lg:hidden">
              <BrandLogo size={28} />
            </div>
            <div className="hidden items-center gap-2 text-[13px] lg:flex">
              <span className="text-[#6c7570] dark:text-[#8b9891]">
                {isAdmin ? 'Admin Console' : 'Faiz Bank'}
              </span>
              <ChevronRight size={14} className="text-[#b1bab4] dark:text-[#414f49]" />
              <span className="font-semibold text-[#0f1714] dark:text-[#f4f3ee]">{currentLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden items-center gap-2 rounded-lg border border-[#d6d9d4] bg-[#f6f7f5] px-3 py-2 text-[12.5px] text-[#5a635e] transition hover:border-[#b7bdb7] hover:text-[#0f1714] sm:inline-flex dark:border-[#2a332f] dark:bg-[#161c1a] dark:text-[#8f9c96] dark:hover:border-[#3c4843] dark:hover:text-white"
            >
              <Search size={13} />
              <span>Search or jump…</span>
              <kbd className="rounded border border-[#d6d9d4] bg-white px-1.5 font-mono text-[10px] dark:border-[#2c3632] dark:bg-[#0f1412]">
                ⌘K
              </kbd>
            </button>
            {!isAdmin && (
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative grid size-9 place-items-center rounded-lg border border-[#d6d9d4] bg-white text-[#222d28] transition hover:bg-[#f4f5f2] dark:border-[#2a332f] dark:bg-[#161c1a] dark:text-[#dde2df] dark:hover:bg-[#1f2724]"
              >
                <Bell size={15} />
                {unreadCount > 0 && (
                  <span className="absolute right-2 top-2 size-1.5 rounded-full bg-[#0e6245] dark:bg-[#3cd09d]" />
                )}
              </Link>
            )}
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} showLabel />
          </div>
        </header>

        <nav className="flex gap-1.5 overflow-x-auto border-b border-[#e2e4e0] bg-white px-4 py-2 lg:hidden dark:border-[#232b28] dark:bg-[#101513]">
          {nav.map(([label, to, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin'}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                  isActive
                    ? 'bg-[#0f1714] text-[#f6f5f0] dark:bg-[#22a87b] dark:text-[#08120e]'
                    : 'text-[#5a635e] hover:bg-[#eff1ed] dark:text-[#929e98]'
                }`
              }
            >
              <Icon size={13} />
              {label}
            </NavLink>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6 lg:p-7">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        actions={paletteActions}
      />
    </div>
  )
}

const PREVIEW_ACTIVITY = [
  { id: 1, label: 'Salary settlement', meta: 'Today · 09:14 AM', amount: '+₹64,500.00', dir: 'CREDIT' },
  { id: 2, label: 'Cloud infrastructure', meta: 'Yesterday · 06:40 PM', amount: '−₹4,220.00', dir: 'DEBIT' },
  { id: 3, label: 'Transfer from Savings', meta: 'May 14 · 11:05 AM', amount: '+₹12,000.00', dir: 'CREDIT' },
]

function HeroCardShowcase() {
  const [visible, setVisible] = useState(true)
  const [tab, setTab] = useState('ALL')
  const shown = tab === 'ALL' ? PREVIEW_ACTIVITY : PREVIEW_ACTIVITY.filter((r) => r.dir === tab)

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.08 }}
      className="mx-auto w-full max-w-[490px] space-y-3"
    >
      <FaizMetalCard
        balance="₹ 1,42,810.00"
        accountNumber="4821904410287731"
        type="PRIVATE"
        status="ACTIVE"
        visible={visible}
        onToggleVisible={() => setVisible((v) => !v)}
        copyable={false}
      />

      {/* Crisp floating live activity card below metal card */}
      <div className="rounded-2xl border border-[#dfe2dd] bg-white p-4 shadow-[0_18px_40px_-24px_rgba(15,23,20,0.22)] dark:border-[#252f2b] dark:bg-[#121715]">
        <div className="mb-3 flex items-center justify-between">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5a635e] dark:text-[#8f9c96]">
            Recent activity
          </span>
          <div className="flex gap-1 rounded-lg bg-[#f2f3f1] p-0.5 dark:bg-[#1a211e]">
            {['ALL', 'CREDIT', 'DEBIT'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                  tab === k
                    ? 'bg-white text-[#0f1714] shadow-sm dark:bg-[#0d1110] dark:text-[#f4f3ee]'
                    : 'text-[#6c7570] hover:text-[#0f1714] dark:text-[#8a9790]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="divide-y divide-[#eff1ee] dark:divide-[#1e2623]">
          {shown.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-8 place-items-center rounded-lg border ${
                    item.dir === 'CREDIT'
                      ? 'border-[#c2e2d5] bg-[#eaf5f0] text-[#0e6245] dark:border-[#1e4637] dark:bg-[#10261e] dark:text-[#45cfa0]'
                      : 'border-[#e2e4e0] bg-[#f4f5f2] text-[#4c5651] dark:border-[#2a332f] dark:bg-[#1a211e] dark:text-[#a8b3ad]'
                  }`}
                >
                  {item.dir === 'CREDIT' ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[#0f1714] dark:text-[#f4f3ee]">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-[#6c7570] dark:text-[#87948d]">{item.meta}</p>
                </div>
              </div>
              <strong
                className={`tabular font-mono text-[12.5px] font-semibold ${
                  item.dir === 'CREDIT'
                    ? 'text-[#0e6245] dark:text-[#3cd09d]'
                    : 'text-[#0f1714] dark:text-[#e6eae8]'
                }`}
              >
                {visible ? item.amount : '••••'}
              </strong>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

function Landing() {
  const { roles, theme, toggleTheme } = useSession()
  if (roles?.length) {
    return <Navigate to={roles.includes('ROLE_ADMIN') ? '/admin' : '/dashboard'} replace />
  }

  return (
    <div className="min-h-screen bg-[#f3f4f2] dark:bg-[#0b0e0d]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e2e4e0]/90 bg-white/90 backdrop-blur-md dark:border-[#222a27] dark:bg-[#0d1210]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" aria-label="Faiz Bank home">
            <BrandLogo size={34} subtitle="Digital Banking" />
          </Link>

          <nav className="hidden items-center gap-7 text-[13.5px] font-medium text-[#4c5651] md:flex dark:text-[#98a49e]">
            <a href="#features" className="transition hover:text-[#0f1714] dark:hover:text-white">
              Features
            </a>
            <a href="#security" className="transition hover:text-[#0f1714] dark:hover:text-white">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
            <Link className={`${secondary} !px-3.5 !py-2`} to="/login">
              Sign in
            </Link>
            <Link className={`${button} hidden !px-4 !py-2 sm:inline-flex`} to="/register">
              Open account <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      {/* Flagship Hero */}
      <section className="faiz-light-surface border-b border-[#e2e4e0] dark:border-[#202825]">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-20 lg:pt-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d6ccb2] bg-[#faf7ef] px-3.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#7a5d22] dark:border-[#4b3e22] dark:bg-[#1a1710] dark:text-[#d9bd82]">
              <span className="size-1.5 rounded-full bg-[#c8a96a]" />
              Faiz Bank · Modern Banking Simulation
            </span>

            <h1 className="mt-6 max-w-xl text-4xl font-bold leading-[1.06] tracking-[-0.035em] text-[#0f1714] sm:text-[56px] dark:text-[#f6f5f0]">
              Your money, in a{' '}
              <span className="text-[#0e6245] dark:text-[#2ec08e]">clearer view.</span>
            </h1>

            <p className="mt-5 max-w-lg text-[16px] leading-[1.68] text-[#4e5853] dark:text-[#9da9a3]">
              Experience private-grade digital banking in a safe sandbox. Move funds with
              idempotency guarantees, inspect balanced journals, and export statements instantly.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className={`${accentButton} !px-6 !py-3 text-[14px]`}>
                Open demo account <ArrowRight size={15} />
              </Link>
              <a href="#features" className={`${secondary} !px-6 !py-3 text-[14px]`}>
                Explore platform
              </a>
            </div>

            <div className="mt-10 grid max-w-lg grid-cols-3 gap-5 border-t border-[#d8dbd5] pt-6 dark:border-[#252e2a]">
              {[
                ['Double-entry', 'Verified ledger'],
                ['Rotating JWT', 'Session defense'],
                ['CSV & PDF', 'Instant exports'],
              ].map(([heading, sub]) => (
                <div key={heading}>
                  <p className="font-display text-[14.5px] font-bold text-[#0f1714] dark:text-[#f4f3ee]">
                    {heading}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#606a65] dark:text-[#86938c]">{sub}</p>
                </div>
              ))}
            </div>
          </motion.div>

          <HeroCardShowcase />
        </div>
      </section>

      {/* Feature showcase */}
      <section id="features" className="bg-white py-20 dark:bg-[#101513]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9e7c37] dark:text-[#d4b577]">
                Platform capabilities
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-[#0f1714] sm:text-4xl dark:text-[#f4f3ee]">
                Built with the precision of a real bank.
              </h2>
            </div>
            <p className="max-w-sm text-[13.5px] text-[#5a635e] dark:text-[#929e98]">
              Every screen pairs refined craft with real Spring Boot banking APIs and fast keyboard
              workflows.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                num: '01',
                icon: CreditCard,
                title: 'Instant Money Desk',
                desc: 'Deposit, withdraw, and transfer funds using UUID idempotency keys and masked recipient verification before posting.',
              },
              {
                num: '02',
                icon: FileSpreadsheet,
                title: 'Searchable Ledger & Exports',
                desc: 'Filter by type, direction, amount range, or date. Click any row for a slide-over receipt drawer, or export CSV & PDF.',
              },
              {
                num: '03',
                icon: Scale,
                title: 'Admin Reconciliation',
                desc: 'Manage customer lifecycles, apply audited adjustments, reverse transactions, and verify journal balance integrity.',
              },
            ].map((f) => (
              <div
                key={f.num}
                className="group flex flex-col justify-between rounded-2xl border border-[#e2e4e0] bg-[#fafbf9] p-7 transition-all hover:-translate-y-1 hover:border-[#0e6245]/50 hover:bg-white hover:shadow-[0_18px_40px_-24px_rgba(15,23,20,0.2)] dark:border-[#232b28] dark:bg-[#141a18] dark:hover:border-[#22a87b]/50 dark:hover:bg-[#171f1c]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="grid size-11 place-items-center rounded-xl border border-[#c2e2d5] bg-[#eaf5f0] text-[#0e6245] dark:border-[#1e4637] dark:bg-[#10261e] dark:text-[#45cfa0]">
                      <f.icon size={20} />
                    </span>
                    <span className="font-mono text-[12px] font-semibold text-[#b08d47] dark:text-[#d4b577]">
                      {f.num}
                    </span>
                  </div>
                  <h3 className="mt-6 text-[18px] font-bold tracking-[-0.015em] text-[#0f1714] dark:text-[#f4f3ee]">
                    {f.title}
                  </h3>
                  <p className="mt-2.5 text-[13.5px] leading-[1.65] text-[#56605b] dark:text-[#96a39c]">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security architectural band */}
      <section id="security" className="faiz-architectural-bg border-y border-[#1e2925] py-20 text-[#f4f3ee]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d4b577]">
                Security architecture
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Engineered for integrity from database to browser.
              </h2>
              <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-[#a6b5ae]">
                Faiz Bank is an educational simulation designed to demonstrate production banking
                controls — no real currency or cards are ever processed.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#c8a96a] px-5 py-2.5 text-[13.5px] font-bold text-[#0f1714] transition hover:bg-[#d6ba7f]"
                >
                  Create free demo account <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {[
                [Lock, 'Rotating JWT Tokens', 'Short-lived access tokens with HttpOnly refresh cookie rotation and reuse detection.'],
                [ShieldCheck, 'Audit Logging', 'Every status change, balance adjustment, and transaction reversal requires a logged reason.'],
                [Scale, 'Balanced Ledger', 'All money movements post paired debit and credit journal entries checked by reconciliation.'],
                [Activity, 'Rate Limiting & Outbox', 'Redis rate limits protect auth routes while transactional outbox events drive notifications.'],
              ].map(([Icon, h, p]) => (
                <div
                  key={h}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm"
                >
                  <Icon size={18} className="text-[#d4b577]" />
                  <h3 className="mt-3 text-[14.5px] font-bold text-white">{h}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#9fb0a8]">{p}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white dark:bg-[#0d1210]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-7 text-[12.5px] text-[#5a635e] sm:px-8 dark:text-[#86938c]">
          <BrandLogo size={28} subtitle="Digital Banking" />
          <span>© {new Date().getFullYear()} Faiz Bank · Educational simulation only · No real funds</span>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  const [roles, setRoles] = useState(null)
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState(() => localStorage.getItem('bank-theme') || 'light')
  const [toasts, setToasts] = useState([])
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useContext(QueryClientContext)

  const dismissToast = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback((message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((list) => [...list.slice(-3), { id, message, tone }])
    setTimeout(() => {
      setToasts((list) => list.filter((t) => t.id !== id))
    }, 4200)
  }, [])

  useEffect(() => {
    refresh()
      .then((session) => setRoles(session.roles))
      .catch(() => setRoles(null))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (location.pathname === '/' && window.location.hash.startsWith('#reset=')) {
      navigate(`/login${window.location.hash}`, { replace: true })
    }
  }, [location.pathname, navigate])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('bank-theme', theme)
  }, [theme])

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {})
    setToken(null)
    setRoles(null)
    queryClient?.clear()
    navigate('/login')
  }, [navigate, queryClient])

  const value = useMemo(
    () => ({
      roles,
      setRoles,
      loading,
      logout,
      theme,
      toggleTheme: () => setTheme((x) => (x === 'dark' ? 'light' : 'dark')),
      notify,
    }),
    [roles, loading, logout, theme, notify],
  )

  return (
    <Session.Provider value={value}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/login"
          element={
            <Suspense fallback={<Skeleton className="mx-auto mt-20 h-96 max-w-md" />}>
              <AuthPage mode="login" />
            </Suspense>
          }
        />
        <Route
          path="/register"
          element={
            <Suspense fallback={<Skeleton className="mx-auto mt-20 h-[500px] max-w-lg" />}>
              <AuthPage mode="register" />
            </Suspense>
          }
        />

        <Route element={<Protected roles="ROLE_CUSTOMER" />}>
          <Route element={<Shell />}>
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <CustomerPages page="dashboard" />
                </Suspense>
              }
            />
            <Route
              path="/transactions"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <CustomerPages page="transactions" />
                </Suspense>
              }
            />
            <Route
              path="/profile"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <CustomerPages page="profile" />
                </Suspense>
              }
            />
            <Route
              path="/notifications"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <CustomerPages page="notifications" />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route element={<Protected roles="ROLE_ADMIN" />}>
          <Route element={<Shell />}>
            <Route
              path="/admin"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <AdminPages page="dashboard" />
                </Suspense>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <AdminPages page="customers" />
                </Suspense>
              }
            />
            <Route
              path="/admin/transactions"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <AdminPages page="transactions" />
                </Suspense>
              }
            />
            <Route
              path="/admin/reconciliation"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <AdminPages page="reconciliation" />
                </Suspense>
              }
            />
            <Route
              path="/admin/audit"
              element={
                <Suspense fallback={<Skeleton className="h-72" />}>
                  <AdminPages page="audit" />
                </Suspense>
              }
            />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastStack toasts={toasts} dismiss={dismissToast} />
    </Session.Provider>
  )
}
