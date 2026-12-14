import { Link } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { useTareas, useSesiones, resumirSesiones } from '../lib/datos'
import { etiquetaVencimiento, formatoFecha } from '../lib/util'
import { Card } from '../components/ui'
import Icon from '../components/Icon'

export default function Inicio() {
  const { t, idioma } = useT()
  const { perfil } = useAuth()
  const { tareas, cargando } = useTareas()
  const { sesiones } = useSesiones(7)
  const r = resumirSesiones(sesiones)
  const proximas = tareas.filter((x) => x.estado !== 'hecha').slice(0, 4)

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-3xl bg-brand-700 p-6 text-white">
        <p className="font-display text-lg font-semibold text-brand-100">{t('inicio_hola')}{perfil?.codigo ? `, ${perfil.codigo}` : ''}</p>
        <p className="mt-1 font-display text-2xl font-bold leading-tight sm:text-3xl">{t('app_lema')}</p>
        {!perfil?.grupo && <p className="mt-3 rounded-2xl bg-brand-600 px-4 py-2 text-sm">{t('sin_grupo')}</p>}
        <Link to="/foco"
          className="mt-5 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-mint-500 px-5 font-display text-lg font-bold text-brand-900 hover:bg-mint-100">
          <Icon name="focus" /> {t('inicio_empezar')}
        </Link>
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-bold text-brand-900">{t('inicio_semana')}</h2>
        <div className="grid grid-cols-3 gap-3">
          {[
            { v: r.sesiones, l: t('est_sesiones'), c: 'bg-brand-50 text-brand-700' },
            { v: r.minutos, l: t('est_minutos'), c: 'bg-mint-50 text-mint-700' },
            { v: r.salidasHora ?? '—', l: t('est_interrupciones'), c: 'bg-sand-100 text-sand-700' },
          ].map((x) => (
            <div key={x.l} className={`rounded-3xl p-4 ${x.c}`}>
              <div className="font-display text-3xl font-extrabold">{x.v}</div>
              <div className="text-xs font-bold leading-tight sm:text-sm">{x.l}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-brand-900">{t('inicio_proximas')}</h2>
          <Link to="/tareas" className="min-h-11 content-center text-sm font-bold text-brand-600">{t('nav_tareas')} →</Link>
        </div>
        <Card className="p-2">
          {cargando ? <p className="p-4 text-slate-500">{t('cargando')}</p>
            : proximas.length === 0 ? <p className="p-4 text-slate-600">{t('inicio_sin_tareas')}</p>
            : (
              <ul className="divide-y divide-brand-50">
                {proximas.map((x) => {
                  const et = etiquetaVencimiento(x.vence, t)
                  return (
                    <li key={x.id} className="flex items-center gap-3 px-3 py-3">
                      <span className={`h-3 w-3 shrink-0 rounded-full ${x.prioridad === 1 ? 'bg-red-500' : x.prioridad === 2 ? 'bg-amber-500' : 'bg-mint-500'}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{x.titulo}</p>
                        <p className="truncate text-sm text-slate-600">{x.curso}{x.vence ? ` · ${formatoFecha(x.vence, idioma)}` : ''}</p>
                      </div>
                      {et && <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${et.tono === 'rojo' ? 'bg-red-50 text-red-700' : 'bg-sand-100 text-sand-700'}`}>{et.texto}</span>}
                    </li>
                  )
                })}
              </ul>
            )}
        </Card>
      </section>
    </div>
  )
}
