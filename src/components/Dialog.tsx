import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

interface DialogProps {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}

export function Dialog({ title, close, children, wide }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" className={wide ? 'wide' : ''}
      onCancel={close} onClick={event => {
        if (event.target === ref.current) close()
      }}>
      <div className="dialog-content">
        <div className="dialog-title flex items-center justify-between gap-3">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-btn" aria-label="Close" onClick={close}><X /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
