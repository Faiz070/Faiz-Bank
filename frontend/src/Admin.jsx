import { useEffect, useState } from 'react'
import { api } from './api/client'

const input = 'w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent p-2'
const card = 'rounded-xl bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3 overflow-x-auto'
const message = (e) => e.response?.data?.message ?? 'Request failed. Please try again.'

function useData(url, params, version = 0) {
  const [state, setState] = useState({})
  const query = JSON.stringify(params)
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      api.get(url, { params: JSON.parse(query), signal: controller.signal })
        .then((r) => setState({ data: r.data }))
        .catch((e) => { if (!controller.signal.aborted) setState({ error: message(e) }) })
    }, 300)
    return () => { clearTimeout(timer); controller.abort() }
  }, [url, query, version])
  return state
}

function List({ url, q, columns, onPick }) {
  const [page, setPage] = useState(0)
  useEffect(() => setPage(0), [q])
  const { data, error } = useData(url, { q, page })
  if (error) return <p role="alert">{error}</p>
  if (!data) return <p>Loading…</p>
  return (
    <>
      {data.length === 0 ? <p>Nothing to show.</p> : (
        <table className="w-full text-left text-sm">
          <thead><tr>{columns.map((c) => <th key={c} className="pr-3">{c}</th>)}</tr></thead>
          <tbody>{data.map((row) => (
            <tr key={row.id}>
              {columns.map((c) => <td key={c} className="pr-3 py-1">{row[c]}</td>)}
              {onPick && <td><button className="underline" onClick={() => onPick(row.id)}>View</button></td>}
            </tr>
          ))}</tbody>
        </table>
      )}
      <button className="mr-3 underline disabled:opacity-40" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
      <button className="underline disabled:opacity-40" disabled={data.length < 20} onClick={() => setPage(page + 1)}>Next</button>
    </>
  )
}

function Customer({ id, back }) {
  const [version, setVersion] = useState(0)
  const [note, setNote] = useState('')
  const { data, error } = useData(`/admin/customers/${id}`, {}, version)
  if (!data) return <p>{error ?? 'Loading…'}</p>
  const c = data[0]

  async function run(action, done) {
    try {
      await action()
      setNote(done)
      setVersion((v) => v + 1)
    } catch (e) {
      setNote(message(e))
    }
  }
  function save(e) {
    e.preventDefault()
    const body = { ...Object.fromEntries(new FormData(e.target)), version: c.version }
    run(() => api.put(`/admin/customers/${id}`, body), 'Saved.')
  }
  function setStatus(accountId, status) {
    const reason = window.prompt(`Reason for setting status to ${status}:`)
    if (reason?.trim()) run(() => api.patch(`/admin/accounts/${accountId}/status`, { status, reason }), 'Status updated.')
  }

  return (
    <section className={card}>
      <button className="underline" onClick={back}>Back</button>
      <p>{c.email} · born {c.dateOfBirth}</p>
      {data.map((a) => (
        <div key={a.accountId}>
          <p>{a.type} {a.accountNumber} · ₹ {a.balance} · {a.status}</p>
          {a.status !== 'CLOSED' && ['ACTIVE', 'BLOCKED', 'FROZEN', 'CLOSED'].filter((s) => s !== a.status).map((s) => (
            <button key={s} className="mr-3 underline" onClick={() => setStatus(a.accountId, s)}>Set {s}</button>
          ))}
        </div>
      ))}
      <form key={c.version} onSubmit={save} className="space-y-2">
        {[['fullName', 'Full name'], ['mobile', 'Mobile'], ['address', 'Address']].map(([name, label]) => (
          <label key={name} className="block text-sm">{label}<input name={name} defaultValue={c[name]} required className={input} /></label>
        ))}
        <button className="rounded-lg bg-blue-900 px-4 py-2 text-white">Save</button>
      </form>
      {note && <p role="status">{note}</p>}
    </section>
  )
}

export default function Admin() {
  const [tab, setTab] = useState('Customers')
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState(null)
  const stats = useData('/admin/dashboard', {}, `${tab}${picked}`)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Customers', 'customers'], ['Active', 'activeAccounts'], ['Blocked', 'blockedAccounts'], ['Volume ₹', 'volume']].map(([label, key]) => (
          <div key={key} className={card}><p className="text-sm">{label}</p><p className="text-xl font-semibold">{stats.data?.[key] ?? '…'}</p></div>
        ))}
      </div>
      <nav className="flex gap-4">
        {['Customers', 'Transactions', 'Audit logs'].map((t) => (
          <button key={t} className={t === tab ? 'font-semibold' : 'underline'} onClick={() => { setTab(t); setPicked(null) }}>{t}</button>
        ))}
      </nav>
      {picked ? <Customer id={picked} back={() => setPicked(null)} /> : (
        <section className={card}>
          {tab === 'Customers' && <>
            <input aria-label="Search customers" placeholder="Name, email or account number" value={q} onChange={(e) => setQ(e.target.value)} className={input} />
            <List key="c" url="/admin/customers" q={q} columns={['fullName', 'email']} onPick={setPicked} />
          </>}
          {tab === 'Transactions' && <List key="t" url="/admin/transactions" columns={['createdAt', 'accountNumber', 'type', 'amount']} />}
          {tab === 'Audit logs' && <List key="a" url="/admin/audit-logs" columns={['createdAt', 'action', 'targetType', 'targetId', 'note']} />}
        </section>
      )}
    </div>
  )
}
