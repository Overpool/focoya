import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { iniciarSesion, msRestantes, sesionActiva, terminarSesion } from '../lib/foco'
import { Button, Card, Field, PageTitle, inputClass } from '../components/ui'
import Icon from '../components/Icon'

const DURACIONES = [25, 50, 90]

function useWakeLock(activo) {
  const ref = useRef(null)
  useEffect(() => {
    if (!activo || !('wakeLock' in navigator)) return
    let cancelado = false
    const pedir = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (cancelado) lock.release()
        else ref.current = lock
      } catch { /* el navegador puede negarlo; la sesión sigue igual */ }
    }
    pedir()
    const alVolver = () => { if (document.visibilityState === 'visible') pedir() }
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      cancelado = true
      document.removeEventListener('visibilitychange', alVolver)
      ref.current?.release?.()
      ref.current = null
    }
  }, [activo])
}

function Reloj({ sesion, onFin }) {
  const { t } = useT()
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => {
      setTick((n) => n + 1)
      if (msRestantes(sesion) <= 0) onFin()
    }, 1000)
    return () => clearInterval(id)
  }, [sesion, onFin])

  const restante = msRestantes(sesion)
  const total = sesion.minutosPlaneados * 60000
  const progreso = 1 - restante / total
  const mm = String(Math.floor(restante / 60000)).padStart(2, '0')
  const ss = String(Math.floor((restante % 60000) / 1000)).padStart(2, '0')
  const R = 120, C = 2 * Math.PI * R
  const actual = sesionActiva() || sesion

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-72 w-72 sm:h-80 sm:w-80">
        <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="140" cy="140" r={R} fill="none" stroke="#E6DFFB" strokeWidth="18" />
          <circle cx="140" cy="140" r={R} fill="none" stroke="#23B5A8" strokeWidth="18" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - progreso)} style={{ transition: 'stroke-dashoffset 1s linear' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center" role="timer" aria-live="off">
          <Icon name="moon" size={30} className="text-brand-600" />
          <span className="font-display text-6xl font-extrabold tabular-nums text-brand-900">{mm}:{ss}</span>
          <span className="text-sm font-bold text-slate-600">{t('foco_restante')}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-full bg-sand-100 px-4 py-2 text-sm font-bold text-sand-700">
        <span className="font-display text-lg">{actual.interrupciones}</span> {t('foco_salidas')}
      </div>
    </div>
  )
}

export default function Foco() {
  const { t } = useT()
  const [sesion, setSesion] = useState(() => sesionActiva())
  const [resumen, setResumen] = useState(null)
  const [minutos, setMinutos] = useState(25)
  const [lugar, setLugar] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useWakeLock(Boolean(sesion))

  const empezar = async () => {
    setOcupado(true)
    const s = await iniciarSesion({ origen: 'manual', lugar, minutos })
    setSesion(s); setResumen(null); setOcupado(false)
  }

  const terminar = async (cierre) => {
    if (!sesionActiva()) { setSesion(null); return }
    const r = await terminarSesion(cierre)
    setSesion(null)
    setResumen(r)
  }
  const finPorTiempo = useRef(() => terminar('tiempo'))
  finPorTiempo.current = () => terminar('tiempo')

  if (resumen) {
    return (
      <div className="flex flex-col items-center gap-5 pt-4 text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-mint-100 text-mint-700"><Icon name="check" size={40} stroke={3} /></span>
        <h1 className="font-display text-3xl font-bold text-brand-900">{resumen.completada ? t('foco_completada') : t('foco_resumen')}</h1>
        <div className="grid w-full max-w-md grid-cols-2 gap-3">
          <div className="rounded-3xl bg-brand-50 p-4"><div className="font-display text-3xl font-extrabold text-brand-700">{Math.round(resumen.minutos_activos)}</div><div className="text-sm font-bold text-brand-900">{t('est_minutos')}</div></div>
          <div className="rounded-3xl bg-sand-100 p-4"><div className="font-display text-3xl font-extrabold text-sand-700">{resumen.interrupciones}</div><div className="text-sm font-bold text-sand-700">{t('foco_salidas')}</div></div>
        </div>
        <div className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
          <Button className="flex-1" onClick={() => setResumen(null)}>{t('foco_otra')}</Button>
          <Link to="/" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-brand-50 font-display font-semibold text-brand-700">{t('foco_volver')}</Link>
        </div>
      </div>
    )
  }

  if (sesion) {
    return (
      <div className="flex flex-col items-center gap-6 pt-2">
        <p className="font-display text-lg font-semibold text-brand-700">{t('foco_titulo')}{sesion.lugar ? ` · ${sesion.lugar}` : ''}</p>
        <Reloj sesion={sesion} onFin={() => finPorTiempo.current()} />
        <Card className="w-full max-w-md bg-brand-50">
          <p className="flex items-center gap-2 font-display font-bold text-brand-900"><Icon name="bell" size={20} /> {t('foco_dnd_titulo')}</p>
          <p className="mt-1 text-sm text-slate-700">{t('foco_dnd_texto')}</p>
          <p className="mt-2 text-xs text-slate-600">{t('foco_pantalla')}</p>
        </Card>
        <Button variant="danger" className="w-full max-w-md" onClick={() => terminar('manual')}>{t('foco_terminar')}</Button>
      </div>
    )
  }

  return (
    <div>
      <PageTitle sub={t('foco_iniciar_con')}>{t('foco_titulo')}</PageTitle>
      <Card className="flex flex-col gap-5">
        <div>
          <p className="mb-2 text-sm font-bold text-brand-900">{t('foco_duracion')}</p>
          <div className="grid grid-cols-3 gap-2">
            {DURACIONES.map((m) => (
              <button key={m} onClick={() => setMinutos(m)} aria-pressed={minutos === m}
                className={`min-h-14 rounded-2xl font-display text-lg font-bold ${minutos === m ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>
                {m} min
              </button>
            ))}
          </div>
        </div>
        <Field label={t('foco_lugar')}>
          <input className={inputClass} maxLength={40} value={lugar} onChange={(e) => setLugar(e.target.value)} placeholder="Ej.: Biblioteca" />
        </Field>
        <Button onClick={empezar} disabled={ocupado} className="min-h-14 text-lg"><Icon name="focus" /> {t('foco_iniciar')}</Button>
      </Card>
      <Link to="/ajustes#tarjetas" className="mt-4 flex min-h-14 items-center gap-3 rounded-3xl border border-mint-100 bg-mint-50 px-5 py-3 font-semibold text-mint-700">
        <Icon name="nfc" /> {t('aj_tarjetas')} →
      </Link>
    </div>
  )
}
