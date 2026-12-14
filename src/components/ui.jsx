export function Card({ className = '', children }) {
  const fondo = /(^|\s)bg-/.test(className) ? '' : 'bg-white'
  return <div className={`rounded-3xl border border-brand-100 p-5 shadow-sm ${fondo} ${className}`}>{children}</div>
}

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const estilos = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-brand-200',
    secondary: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
    ghost: 'bg-transparent text-brand-700 hover:bg-brand-50',
    danger: 'bg-red-50 text-red-700 hover:bg-red-100',
  }
  return (
    <button
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-display text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed ${estilos[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-bold text-brand-900">{label}</span>
      {children}
      {hint && <span className="text-xs text-slate-600">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'min-h-12 w-full rounded-2xl border border-brand-200 bg-white px-4 text-base text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

export function PageTitle({ children, sub }) {
  return (
    <header className="mb-5">
      <h1 className="font-display text-2xl font-bold text-brand-900 sm:text-3xl">{children}</h1>
      {sub && <p className="mt-1 text-slate-600">{sub}</p>}
    </header>
  )
}

export function Spinner({ label }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-brand-600" role="status">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" />
      {label && <span className="text-sm">{label}</span>}
    </div>
  )
}
