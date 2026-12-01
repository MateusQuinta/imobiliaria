import { useSyncExternalStore } from 'react'
import toast from 'react-hot-toast'

const KEY = 'vivabelle_favorites'
const EVENT = 'vivabelle:favorites'
const read = () => { try { return localStorage.getItem(KEY) || '[]' } catch { return '[]' } }
const subscribe = (notify) => {
  window.addEventListener(EVENT, notify)
  window.addEventListener('storage', notify)
  return () => { window.removeEventListener(EVENT, notify); window.removeEventListener('storage', notify) }
}

export function useFavorites() {
  const snapshot = useSyncExternalStore(subscribe, read, () => '[]')
  let ids = []
  try { const data = JSON.parse(snapshot); if (Array.isArray(data)) ids = data.map(String) } catch { /* Ignore invalid saved data. */ }
  const favorites = new Set(ids)
  const save = (values, message) => {
    try {
      localStorage.setItem(KEY, JSON.stringify([...values]))
      window.dispatchEvent(new Event(EVENT))
      toast.success(message)
    } catch { toast.error('Não foi possível salvar os favoritos neste navegador.') }
  }
  const toggleFavorite = (id) => {
    const next = new Set(favorites)
    const key = String(id)
    const removing = next.has(key)
    if (removing) next.delete(key)
    else next.add(key)
    save(next, removing ? 'Removido dos favoritos' : 'Adicionado aos favoritos')
  }
  return { favorites, toggleFavorite, clearFavorites: () => save(new Set(), 'Lista de favoritos limpa'), isFavorite: id => favorites.has(String(id)), favoriteCount: favorites.size, loaded: true }
}
