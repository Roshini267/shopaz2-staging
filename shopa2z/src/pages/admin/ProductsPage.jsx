import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { Modal } from '@/components/common/Modal'
import { Async, DetailList, Status, Tabs } from '@/components/common/ui'
import { SelectField } from '@/components/forms/Fields'
import { DashHead } from '@/components/layout/DashboardLayout'
import { useToast } from '@/context/ToastContext'
import { categoryName, shopCategories } from '@/data/categories'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useQuery } from '@/hooks/useQuery'
import { complaintService, orderService, productService } from '@/services'
import { inr } from '@/utils/format'

export default function ProductsPage() {
  usePageTitle('Product management')
  const toast = useToast()
  const [tab, setTab] = useState('Pending')
  const [cat, setCat] = useState('')
  const [view, setView] = useState(null)
  const q = useQuery(async () => { const [products, complaints, orders] = await Promise.all([productService.list({ limit: 100 }), complaintService.list({ type: 'Product damage' }), orderService.list({ limit: 100 })]); return { products, reports: complaints.map((c) => ({ ...c, product: orders.find((o) => o.id === c.orderId)?.items[0]?.name })) } }, [], ['products', 'complaints'])
  const set = async (p, status) => {
    try {
      if (status === 'Rejected') await productService.setApproval(p.id, 'REJECTED')
      else if (status === 'Live' && (p.status === 'Pending' || p.status === 'Rejected')) await productService.setApproval(p.id, 'APPROVED')
      else await productService.update(p.id, { status })
      toast.success(`${p.name}: ${status.toLowerCase()}`)
      setView(null)
    } catch (err) {
      toast.error(err.message || 'Could not update product status')
    }
  }
  const acts = (p) => ({ Pending: [['Approve', 'Live', 'green'], ['Reject', 'Rejected', 'ghost']], Live: [['Pause', 'Paused', 'ghost']], Paused: [['Make live', 'Live', 'green']], Rejected: [['Approve', 'Live', 'green']] })[p.status].map(([l, s, v]) => <Button key={l} size="sm" variant={v} onClick={() => set(p, s)}>{l}</Button>)
  return (
    <>
      <DashHead title="Product management" text="Approve new listings and act on reports."><SelectField id="cat" aria-label="Category" placeholder="All categories" options={shopCategories} value={cat} onChange={(e) => setCat(e.target.value)} /></DashHead>
      <Async query={q}>
        {({ products, reports }) => {
          const rows = products.filter((p) => !cat || p.category === cat)
          return (
            <>
              <Tabs label="Status" value={tab} onChange={setTab} tabs={[...['Pending', 'Live', 'Paused', 'Rejected'].map((s) => ({ id: s, label: s, count: rows.filter((p) => p.status === s).length })), { id: 'Reports', label: 'Reports', count: reports.length }]} />
              <div className="mt-4" key={tab}>{tab === 'Reports' ? <DataTable rows={reports} empty="No product reports" columns={[{ key: 'subject', label: 'Report', render: (r) => <b>{r.subject}</b> }, { key: 'product', label: 'Product' }, { key: 'against', label: 'Seller' }, { key: 'status', label: 'Status', render: (r) => <Status value={r.status} /> }]} actions={() => <Button size="sm" variant="outline" to="/admin/complaints">Open complaints</Button>} /> : <DataTable rows={rows.filter((p) => p.status === tab)} search={(p) => `${p.name} ${p.sellerName}`} empty={`No ${tab.toLowerCase()} listings`} columns={[{ key: 'name', label: 'Product', render: (p) => <span className="flex items-center gap-3"><img src={p.image} alt="" className="size-11 rounded-lg border border-line bg-white object-contain p-0.5" /><b>{p.name}</b></span> }, { key: 'category', label: 'Category', render: (p) => categoryName(p.category) }, { key: 'sellerName', label: 'Seller' }, { key: 'price', label: 'Price', align: 'right', render: (p) => inr(p.price) }, { key: 'stock', label: 'Stock', align: 'right' }]} actions={(p) => <><Button size="sm" variant="outline" onClick={() => setView(p)}>View</Button>{acts(p)}</>} />}</div>
            </>
          )
        }}
      </Async>
      <Modal open={!!view} onClose={() => setView(null)} title={view?.name ?? ''} wide>{view && <div className="grid gap-5 sm:grid-cols-[200px_1fr]"><img src={view.image} alt="" className="w-full rounded-xl border border-line object-contain p-2" /><div><p>{view.description}</p><DetailList items={{ Seller: view.sellerName, Price: inr(view.price), MRP: inr(view.mrp), Stock: view.stock, ...view.specs }} /><div className="mt-4 flex gap-2">{acts(view)}</div></div></div>}</Modal>
    </>
  )
}
