import { Camera, Eye, EyeOff, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { readImage } from '@/utils/image'

function Wrap({ id, label, hint, error, optional, children, className = '' }) {
  return (
    <div className={className}>
      {label && <label htmlFor={id} className="mb-1.5 block text-sm font-bold">{label}{optional && <span className="ml-1.5 font-normal text-sub">Optional</span>}</label>}
      {children}
      {error ? <p id={`${id}-msg`} className="mt-1.5 text-sm font-medium text-[#a3121c]">{error}</p> : hint && <p id={`${id}-msg`} className="mt-1.5 text-sm text-sub">{hint}</p>}
    </div>
  )
}
const aria = (id, error, hint) => ({ id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? `${id}-msg` : undefined })
const cls = (error) => `field ${error ? '!border-[#b3161f]' : ''}`

export function TextField({ label, hint, error, optional, className, prefix, id, ...p }) {
  return <Wrap {...{ id, label, hint, error, optional, className }}><div className="relative">{prefix && <span className="absolute top-1/2 left-3.5 -translate-y-1/2 text-sub">{prefix}</span>}<input {...p} {...aria(id, error, hint)} className={`${cls(error)} ${prefix ? '!pl-8' : ''}`} /></div></Wrap>
}
export function PasswordField({ label, hint, error, className, id, ...p }) {
  const [show, setShow] = useState(false)
  return (
    <Wrap {...{ id, label, hint, error, className }}>
      <div className="relative"><input {...p} {...aria(id, error, hint)} type={show ? 'text' : 'password'} className={`${cls(error)} !pr-12`} /><button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-sub hover:text-ink">{show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button></div>
    </Wrap>
  )
}
export function SelectField({ label, hint, error, optional, className, id, options, placeholder, ...p }) {
  return <Wrap {...{ id, label, hint, error, optional, className }}><select {...p} {...aria(id, error, hint)} className={cls(error)}>{placeholder && <option value="">{placeholder}</option>}{options.map((o) => { const v = typeof o === 'string' ? { id: o, name: o } : o; return <option key={v.id} value={v.id}>{v.name}</option> })}</select></Wrap>
}
export const TextArea = ({ label, hint, error, optional, className, id, rows = 4, ...p }) => <Wrap {...{ id, label, hint, error, optional, className }}><textarea rows={rows} {...p} {...aria(id, error, hint)} className={cls(error)} /></Wrap>

export function Checkbox({ label, error, id, value, onChange, name }) {
  return <div><label className="flex cursor-pointer items-start gap-2.5 text-sm"><input id={id} name={name} type="checkbox" checked={!!value} onChange={onChange} className="mt-0.5 size-[18px] shrink-0 accent-brand" /><span>{label}</span></label>{error && <p className="mt-1 text-sm font-medium text-[#a3121c]">{error}</p>}</div>
}
export function ChipPicker({ label, options, value, onChange, error, id }) {
  const flip = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  return <Wrap id={id} label={label} error={error}><div id={id} tabIndex={-1} className="flex flex-wrap gap-2">{options.map((o) => <button key={o} type="button" aria-pressed={value.includes(o)} onClick={() => flip(o)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${value.includes(o) ? 'border-brand bg-brand text-white' : 'border-[#cbd2ca] hover:border-brand'}`}>{o}</button>)}</div></Wrap>
}

/** Photo picker with preview. `value` is an array of data URLs. */
export function PhotoField({ label, hint, value, onChange, max = 4, error, optional, id = 'f-photos', big }) {
  const input = useRef(null)
  const [problem, setProblem] = useState('')
  const pick = async (e) => {
    const files = [...e.target.files].slice(0, max - value.length)
    e.target.value = ''
    setProblem('')
    try {
      onChange([...value, ...(await Promise.all(files.map((f) => readImage(f))))])
    } catch (err) {
      setProblem(err.message)
    }
  }
  return (
    <Wrap id={id} label={label} hint={hint} error={problem || error} optional={optional}>
      <input ref={input} type="file" accept="image/*" multiple={max > 1} onChange={pick} className="sr-only" tabIndex={-1} aria-hidden />
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={i} className={`relative overflow-hidden rounded-xl border border-line bg-white ${big ? 'aspect-[4/3] w-full' : 'size-24'}`}><img src={src} alt={`Photo ${i + 1}`} className="size-full object-contain" /><button type="button" onClick={() => onChange(value.filter((_, x) => x !== i))} aria-label={`Remove photo ${i + 1}`} className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-forest/85 text-white"><X className="size-4" /></button></div>
        ))}
        {value.length < max && <button id={id} type="button" onClick={() => input.current.click()} className={`flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#a9c9b5] bg-[#f2f9f3] font-bold text-leaf hover:border-fresh ${big ? 'aspect-[4/3] w-full text-lg' : 'size-24 text-xs'}`}><Camera className={big ? 'size-12' : 'size-6'} />{big ? 'Take or choose a photo' : 'Add photo'}</button>}
      </div>
    </Wrap>
  )
}
export function FileField({ label, hint, value, onChange, id = 'f-file' }) {
  return <Wrap id={id} label={label} hint={hint} optional><div className="flex items-center gap-3"><label className="cursor-pointer rounded-xl border border-[#cbd2ca] px-4 py-2.5 text-sm font-bold hover:border-brand has-focus-visible:outline-2 has-focus-visible:outline-gold">Choose file<input id={id} type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => onChange(e.target.files[0]?.name ?? '')} /></label><span className="truncate text-sm text-sub">{value || 'No file chosen'}</span></div></Wrap>
}
