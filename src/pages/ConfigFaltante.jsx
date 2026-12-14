import { useT } from '../lib/i18n'

export default function ConfigFaltante() {
  const { t } = useT()
  return (
    <div className="flex min-h-full items-center justify-center bg-brand-50 p-6">
      <div className="max-w-lg rounded-3xl bg-white p-8 shadow-xl">
        <img src="/icon.svg" alt="" className="mb-4 h-14 w-14" />
        <h1 className="font-display text-2xl font-bold text-brand-900">{t('config_titulo')}</h1>
        <p className="mt-3 text-slate-700">{t('config_texto')}</p>
        <pre className="mt-4 overflow-x-auto rounded-2xl bg-brand-900 p-4 text-sm text-brand-100">
{`VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...`}
        </pre>
      </div>
    </div>
  )
}
