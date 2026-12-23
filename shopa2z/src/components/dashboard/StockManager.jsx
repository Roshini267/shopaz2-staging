import { PackagePlus, Pause, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/common/Button'
import { DataTable } from '@/components/common/DataTable'
import { ConfirmDialog, Modal } from '@/components/common/Modal'
import { Async, Badge, EmptyState, ErrorNote, Status, Tabs } from '@/components/common/ui'
import { TextField } from '@/components/forms/Fields'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useForm } from '@/hooks/useForm'
import { useQuery } from '@/hooks/useQuery'
import { productService } from '@/services'
import { inr } from '@/utils/format'
import { positive, wholeNumber } from '@/utils/validate'

export const LOW_STOCK = 10
const filters = { all: ['All', () => true], low: ['Low stock', (p) => p.stock > 0 && p.stock < LOW_STOCK], out: ['Out of stock', (p) => !p.stock], pending: ['Waiting for approval', (p) => p.status === 'Pending'], paused: ['Paused', (p) => p.status === 'Paused'] }

function EditForm({ product, onDone }) {
  const variant = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants[0] : null
  const currentTotalStock = variant ? Number(variant.stockQuantity ?? 0) : Number(product.stock ?? 0)
  const reservedStock = variant ? Number(variant.reservedQuantity ?? 0) : 0
  const f = useForm(
    { price: product.price, mrp: product.mrp, stock: currentTotalStock },
    {
      price: positive('a price'),
      stock: (v) => {
        const err = wholeNumber('the stock')(v)
        if (err) return err
        if (+v < reservedStock) return `Stock cannot drop below ${reservedStock} reserved unit(s)`
        return ''
      },
      mrp: (v, all) => (+v >= +all.price ? '' : 'The original price cannot be below the selling price'),
    },
  )
  const produce = product.kind === 'produce'
  return (
    <form noValidate className="space-y-4" onSubmit={f.submit(async (v) => { await productService.updateListing(product, { price: +v.price, mrp: produce ? +v.price : +v.mrp, stock: +v.stock }); onDone() })}>
      <TextField label={`Stock (${product.unit})`} type="number" min={reservedStock} {...f.field('stock')} />
      {reservedStock > 0 && <p className="text-xs text-sub">{reservedStock} unit(s) currently reserved by active orders.</p>}
      <TextField label={`Price per ${product.unit}`} prefix="₹" type="number" min="1" value={f.values.price} id="f-price" error={f.errors.price} onChange={(e) => f.setValues((v) => ({ ...v, price: e.target.value, mrp: produce ? e.target.value : v.mrp }))} />
      {!produce && <TextField label="Original price (MRP)" prefix="₹" type="number" min="1" {...f.field('mrp')} />}<ErrorNote>{f.formError}</ErrorNote><Button type="submit" full busy={f.busy}>Save changes</Button>
    </form>
  )
}

/** Used by farmers for produce and by sellers for inventory. */
export function StockManager({ addTo, addLabel }) {
  const { user } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState('all')
  const [edit, setEdit] = useState(null)
  const [drop, setDrop] = useState(null)
  const q = useQuery(() => productService.list({ sellerId: user.id, limit: 100 }), [user.id], ['products'])
  const toggle = async (p) => {
    try {
      const status = p.status === 'Live' ? 'Paused' : 'Live'
      await productService.update(p.id, { status })
      toast.success(status === 'Live' ? `${p.name} is live again` : `${p.name} is hidden from customers`)
    } catch (err) {
      toast.error(err.message || 'Could not update listing status')
    }
  }
  return (
    <Async query={q} empty={<EmptyState icon={PackagePlus} title="Nothing listed yet" text="Your listings and stock will show here." action={<Button to={addTo}>{addLabel}</Button>} />}>
      {(rows) => (
        <>
          <Tabs value={tab} onChange={setTab} label="Stock filter" tabs={Object.entries(filters).map(([id, [label, fn]]) => ({ id, label, count: rows.filter(fn).length }))} />
          <div className="mt-4">
            <DataTable rows={rows.filter(filters[tab][1])} search={(p) => `${p.name} ${p.brand}`} empty="No listings here"
              columns={[
                { key: 'name', label: 'Listing', render: (p) => <span className="flex items-center gap-3"><img src={p.image} alt="" className="size-11 rounded-lg border border-line bg-white object-contain p-0.5" /><b>{p.name}</b></span> },
                { key: 'price', label: 'Price', align: 'right', render: (p) => `${inr(p.price)} / ${p.unit}` },
                { key: 'stock', label: 'Stock', align: 'right', render: (p) => <span className="inline-flex items-center gap-2">{!p.stock ? <Badge tone="red">Out of stock</Badge> : p.stock < LOW_STOCK && <Badge tone="gold">Low</Badge>}<b>{p.stock}</b></span> },
                { key: 'status', label: 'Status', render: (p) => <Status value={p.status} /> },
              ]}
              actions={(p) => <><Button size="sm" variant="outline" onClick={() => setEdit(p)}>Update</Button>{['Live', 'Paused'].includes(p.status) && <Button size="sm" variant="ghost" onClick={() => toggle(p)} aria-label={`${p.status === 'Live' ? 'Pause' : 'Resume'} ${p.name}`} icon={p.status === 'Live' ? Pause : Play} />}<Button size="sm" variant="ghost" onClick={() => setDrop(p)} aria-label={`Delete ${p.name}`} icon={Trash2} /></>} />
          </div>
          <Modal open={!!edit} onClose={() => setEdit(null)} title={`Update ${edit?.name ?? ''}`}>{edit && <EditForm product={edit} onDone={() => { setEdit(null); toast.success('Listing updated') }} />}</Modal>
          <ConfirmDialog open={!!drop} onClose={() => setDrop(null)} danger title={`Delete ${drop?.name}?`} text="Customers will no longer see it. Past orders are kept." confirm="Delete listing" onConfirm={async () => { await productService.remove(drop.id); setDrop(null); toast.success('Listing deleted') }} />
        </>
      )}
    </Async>
  )
}
