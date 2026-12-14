import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { descargarCSV } from '../lib/util'
import { Button, Card, PageTitle } from '../components/ui'
import Icon from '../components/Icon'

export default function Investigador() {
  const { t } = useT()
  const [filas, setFilas] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('resumen_participantes').select('*').order('codigo').then(({ data, error: err }) => {
      if (err) setError(err.message)
      setFilas(data ?? [])
    })
  }, [])

  if (!filas) return <p className="text-slate-500">{t('cargando')}</p>

  const porGrupo = (g) => filas.filter((f) => f.grupo === g)
  const media = (lista, campo) => {
    const v = lista.map((f) => f[campo]).filter((x) => x !== null && x !== undefined).map(Number)
    return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : '—'
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <PageTitle sub={t('inv_sub')}>{t('inv_titulo')}</PageTitle>
        <Button variant="secondary" className="shrink-0" disabled={!filas.length} onClick={() => descargarCSV('focoya_resumen.csv', filas)}>
          <Icon name="download" size={18} /> <span className="hidden sm:inline">{t('inv_exportar')}</span>
        </Button>
      </div>
      {error && <p className="mb-4 rounded-2xl bg-red-50 p-4 text-red-700">{error}</p>}

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {['A', 'B'].map((g) => {
          const l = porGrupo(g)
          return (
            <Card key={g} className={g === 'A' ? 'bg-brand-50' : 'bg-mint-50'}>
              <p className="font-display text-lg font-bold text-brand-900">{t('inv_grupo')} {g} · {l.length} {t('inv_participantes').toLowerCase()}</p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div><div className="font-display text-2xl font-extrabold text-brand-700">{media(l, 'puntaje_pre')}</div><div className="text-xs font-bold">{t('inv_pre')}</div></div>
                <div><div className="font-display text-2xl font-extrabold text-brand-700">{media(l, 'puntaje_post')}</div><div className="text-xs font-bold">{t('inv_post')}</div></div>
                <div><div className="font-display text-2xl font-extrabold text-mint-700">{media(l, 'cambio')}</div><div className="text-xs font-bold">{t('inv_cambio')}</div></div>
              </div>
            </Card>
          )
        })}
      </div>

      {filas.length === 0 ? <Card><p className="text-slate-600">{t('inv_sin_datos')}</p></Card> : (
        <div className="overflow-x-auto rounded-3xl border border-brand-100 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-brand-50 text-brand-900">
              <tr>
                {['inv_codigo', 'inv_grupo', 'inv_pre', 'inv_post', 'inv_cambio', 'inv_sesiones', 'inv_minutos', 'inv_ih'].map((k) => (
                  <th key={k} className="px-4 py-3 font-bold">{t(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-50">
              {filas.map((f) => (
                <tr key={f.codigo}>
                  <td className="px-4 py-3 font-semibold">{f.codigo}</td>
                  <td className="px-4 py-3">{f.grupo ?? '—'}</td>
                  <td className="px-4 py-3">{f.puntaje_pre ?? '—'}</td>
                  <td className="px-4 py-3">{f.puntaje_post ?? '—'}</td>
                  <td className="px-4 py-3">{f.cambio ?? '—'}</td>
                  <td className="px-4 py-3">{f.sesiones_nfc_qr ?? 0}</td>
                  <td className="px-4 py-3">{Math.round(f.minutos_activos ?? 0)}</td>
                  <td className="px-4 py-3">{f.interrupciones_por_hora ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
