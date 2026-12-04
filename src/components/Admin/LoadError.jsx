export default function LoadError({message,onRetry}) {
  return <div role="alert" className="p-8 sm:p-12 text-center space-y-4">
    <p className="text-sm text-red-800">{message}</p>
    <button type="button" onClick={onRetry} className="btn btn-secondary text-sm">Tentar novamente</button>
  </div>
}
