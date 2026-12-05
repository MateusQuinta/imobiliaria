import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

function outsideDialog(event,dialog) {
  const bounds=dialog.getBoundingClientRect()
  return event.clientX<bounds.left || event.clientX>bounds.right || event.clientY<bounds.top || event.clientY>bounds.bottom
}

export default function Modal({ label, onClose, children, className = '' }) {
  const ref = useRef(null)
  const close = useRef(onClose)
  const backdropPress=useRef(false)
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
  return createPortal(<dialog ref={ref} aria-label={label} className={className}
    onPointerDown={event=>{backdropPress.current=event.target===ref.current && outsideDialog(event,ref.current)}}
    onPointerCancel={()=>{backdropPress.current=false}}
    onClick={event=>{
      // Padding e arraste iniciado no conteúdo não são um clique no fundo externo.
      const dismiss=backdropPress.current && event.target===ref.current && outsideDialog(event,ref.current)
      backdropPress.current=false
      if(dismiss)close.current()
    }}>{children}</dialog>,document.body)
}
