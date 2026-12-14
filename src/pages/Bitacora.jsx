import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { useSesiones, resumirSesiones } from '../lib/datos'
import { descargarCSV, formatoFecha, minutosAHoras } from '../lib/util'
import { Button, Card, PageTitle } from '../components/ui'
import Icon from '../components/Icon'

export default function Bitacora() {
  const { t, idioma } = useT()
  const { perfil } = useAuth()
  const { sesiones, cargando } = useSesiones()
  const r = resumirSesiones(sesiones)

  const exportar = () => descargarCSV(`focoya_bitacora_${perfil?.codigo ?? ''}.csv`, sesiones.map((s) => ({
    codigo: perfil?.codigo, inicio: s.inicio, fin: s.fin, origen: s.origen, lugar: s.lugar,
    minutos_planeados: s.minutos_planeados, minutos_activos: s.minutos_activos, minutos_fuera: s.minutos_fuera,
    interrupciones: s.interrupciones, completada: s.completada, cierre: s.cierre,
  })))

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <PageTitle>{t('bitacora_titulo')}</PageTitle>
        <Button variant="secondary" onClick={exportar} disabled={!sesiones.length} className="shrink-0">
          <Icon name="download" size={18} /> <span className="hidden sm:inline">{t('bitacora_exportar')}</span>
        </Button>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="rounded-3xl bg-brand-50 p-4"><div className="font-display text-2xl font-extrabold text-brand-700">{r.sesiones}</div><div className="text-xs font-bold text-brand-900">{t('est_sesiones')}</div></div>
        <div className="rounded-3xl bg-mint-50 p-4"><div className="font-display text-2xl font-extrabold text-mint-700">{minutosAHoras(r.minutos)}</div><div className="text-xs font-bold text-mint-700">{t('est_minutos')}</div></div>
        <div className="rounded-3xl bg-sand-100 p-4"><div className="font-display text-2xl font-extrabold text-sand-700">{r.salidasHora ?? '—'}</div><div className="text-xs font-bold text-sand-700">{t('est_interrupciones')}</div></div>
      </div>

      {cargando ? <p className="text-slate-500">{t('cargando')}</p>
        : sesiones.length === 0 ? <Card><p className="text-slate-600">{t('bitacora_vacia')}</p></Card>
        : (
          <ul className="flex flex-col gap-3">
            {sesiones.map((s) => (
              <li key={s.id} className="flex items-center gap-4 rounded-3xl border border-brand-100 bg-white p-4">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.origen === 'manual' ? 'bg-brand-50 text-brand-600' : 'bg-mint-50 text-mint-700'}`}>
                  <Icon name={s.origen === 'nfc' ? 'nfc' : s.origen === 'qr' ? 'qr' : 'focus'} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{formatoFecha(s.inicio, idioma)}</p>
                  <p className="truncate text-sm text-slate-600">
                    {s.origen === 'manual' ? t('bit_manual') : s.origen.toUpperCase()}{s.lugar ? ` · ${s.lugar}` : ''}
                    {!s.fin ? ` · ${t('bit_en_curso')}` : !s.completada ? ` · ${t('bit_incompleta')}` : ''}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-display text-lg font-bold text-brand-900">{Math.round(s.minutos_activos ?? 0)} {t('bit_min')}</p>
                  <p className="text-xs font-semibold text-sand-700">{s.interrupciones ?? 0} {t('bit_salidas')}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}
