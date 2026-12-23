import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from './Button'

/** Uses the native dialog element, so focus trapping and Escape work without extra code. */
export function Modal({ open, onClose, title, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose() }} onMouseDown={(e) => e.target === ref.current && onClose()} aria-label={title} className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-2xl bg-white p-0 shadow-lift backdrop:bg-forest/60`}>
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4"><h2 className="text-xl">{title}</h2><button onClick={onClose} aria-label="Close" className="-m-1.5 rounded-lg p-1.5 text-sub hover:bg-mist hover:text-ink"><X className="size-5" /></button></div>
          {children}
        </div>
      )}
    </dialog>
  )
}

export const ConfirmDialog = ({ open, onClose, onConfirm, title, text, confirm, cancel = 'Go back', busy, danger }) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-[#404440]">{text}</p>
    <div className="mt-6 flex justify-end gap-3"><Button variant="outline" onClick={onClose}>{cancel}</Button><Button variant={danger ? 'danger' : 'brand'} onClick={onConfirm} busy={busy}>{confirm}</Button></div>
  </Modal>
)
