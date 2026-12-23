import { Search } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, Pagination } from './ui'

/**
 * Table on wide screens, stacked cards on phones.
 * columns: [{ key, label, render?, align?, primary? }]
 */
export function DataTable({ columns, rows, search, empty = 'Nothing here yet', perPage = 10, actions }) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const found = q && search ? rows.filter((r) => search(r).toLowerCase().includes(q.toLowerCase())) : rows
  const pages = Math.max(1, Math.ceil(found.length / perPage))
  const p = Math.min(page, pages)
  const view = found.slice((p - 1) * perPage, p * perPage)
  const cell = (c, r) => (c.render ? c.render(r) : r[c.key])
  return (
    <div>
      {search && (
        <label className="relative mb-4 block max-w-sm"><span className="sr-only">Search this list</span><Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sub" /><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder="Search this list" className="field !pl-10" /></label>
      )}
      {!view.length ? <EmptyState title={q ? `No results for "${q}"` : empty} /> : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-line bg-ivory text-left text-[13px] text-sub">{columns.map((c) => <th key={c.key} scope="col" className={`px-4 py-3 font-semibold ${c.align === 'right' ? 'text-right' : ''}`}>{c.label}</th>)}{actions && <th scope="col" className="px-4 py-3 text-right font-semibold">Action</th>}</tr></thead>
              <tbody className="divide-y divide-line">{view.map((r) => <tr key={r.id} className="hover:bg-ivory/60">{columns.map((c) => <td key={c.key} className={`px-4 py-3 ${c.align === 'right' ? 'num text-right' : ''}`}>{cell(c, r)}</td>)}{actions && <td className="px-4 py-3"><div className="flex justify-end gap-2">{actions(r)}</div></td>}</tr>)}</tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {view.map((r) => (
              <li key={r.id} className="card p-4">
                {columns.map((c, i) => i === 0 ? <div key={c.key} className="mb-2 font-bold">{cell(c, r)}</div> : <div key={c.key} className="flex items-center justify-between gap-4 py-1 text-sm"><span className="text-sub">{c.label}</span><span className="text-right font-medium">{cell(c, r)}</span></div>)}
                {actions && <div className="mt-3 flex flex-wrap gap-2">{actions(r)}</div>}
              </li>
            ))}
          </ul>
          <Pagination page={p} pages={pages} onChange={setPage} />
        </>
      )}
    </div>
  )
}
