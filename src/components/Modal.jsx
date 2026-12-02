import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function Modal({ label, onClose, children, className = '' }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const cancel = event => { event.preventDefault(); close.current() }
    dialog.addEventListener('cancel', cancel)
    dialog.showModal()
    return () => {
      dialog.removeEventListener('cancel',cancel)
      dialog.close()
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus()
    }
  }, [])
  return createPortal(<dialog ref={ref} aria-label={label} className={className} onClick={event => { if (event.target === ref.current) close.current() }}>{children}</dialog>,document.body)
}
