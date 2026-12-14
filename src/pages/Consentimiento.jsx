import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Button } from '../components/ui'

export default function Consentimiento() {
  const { t } = useT()
  const { actualizarPerfil, salir } = useAuth()
  const [marcado, setMarcado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const aceptar = async () => {
    setEnviando(true)
    await actualizarPerfil({ consentimiento_at: new Date().toISOString() })
    setEnviando(false)
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-brand-50 px-4 py-10">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl sm:p-8">
        <img src="/icon.svg" alt="" className="mb-4 h-14 w-14" />
        <h1 className="font-display text-2xl font-bold text-brand-900">{t('consent_titulo')}</h1>
        <p className="mt-3 leading-relaxed text-slate-700">{t('consent_texto')}</p>
        <label className="mt-5 flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3">
          <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
          <span className="font-semibold text-brand-900">{t('consent_acepto')}</span>
        </label>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button className="flex-1" disabled={!marcado || enviando} onClick={aceptar}>{t('consent_acepto')}</Button>
          <Button variant="ghost" onClick={salir}>{t('aj_salir')}</Button>
        </div>
      </div>
    </div>
  )
}
