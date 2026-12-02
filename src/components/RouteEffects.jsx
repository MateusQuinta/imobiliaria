import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'

export default function RouteEffects() {
  const { pathname,hash } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let target = null
      try { target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null } catch { /* Ignore malformed fragments. */ }
      if (target) target.scrollIntoView()
      else if (type !== 'POP') window.scrollTo(0,0)
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname,hash,type])
  return /^\/(admin|cadastro-|conta-)/.test(pathname) ? <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet> : null
}
