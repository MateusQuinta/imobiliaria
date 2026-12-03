import { useEffect, useState } from 'react'
import { brokerDocumentUrl } from '../../lib/brokerDocuments'
import toast from 'react-hot-toast'

export default function PrivateDocumentButton(props) {
  return <PrivateDocumentAccess key={props.userId+':'+props.path} {...props} />
}

function PrivateDocumentAccess({ path, userId, label = 'Visualizar documento' }) {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!url) return
    const timer = setTimeout(() => setUrl(''), 55000)
    return () => clearTimeout(timer)
  }, [url])
  async function open() {
    setLoading(true)
    try { setUrl(await brokerDocumentUrl(path, userId)) }
    catch (error) { toast.error(error.message) }
    finally { setLoading(false) }
  }
  return url ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-navy-900 underline underline-offset-4">Abrir documento privado ↗</a>
    : <button type="button" className="btn btn-secondary text-xs" disabled={loading || !path} onClick={open}>{loading ? 'Preparando acesso...' : label}</button>
}
