import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { urlInicioFoco } from '../lib/util'
import { Button, Card, Field, PageTitle, inputClass } from '../components/ui'
import Icon from '../components/Icon'

function Tarjetas() {
  const { t } = useT()
  const [lugar, setLugar] = useState('Escritorio')
  const [qr, setQr] = useState('')
  const [estadoNfc, setEstadoNfc] = useState('')
  const nfcDisponible = typeof window !== 'undefined' && 'NDEFReader' in window
  const enlaceNfc = urlInicioFoco('nfc', lugar.trim())
  const enlaceQr = urlInicioFoco('qr', lugar.trim())

  useEffect(() => {
    QRCode.toDataURL(enlaceQr, { width: 600, margin: 2, color: { dark: '#3B2591', light: '#FFFFFF' } })
      .then(setQr).catch(() => setQr(''))
  }, [enlaceQr])

  const grabar = async () => {
    try {
      setEstadoNfc(t('aj_nfc_acerca'))
      const lector = new window.NDEFReader()
      await lector.write({ records: [{ recordType: 'url', data: enlaceNfc }] })
      setEstadoNfc(t('aj_nfc_ok'))
    } catch (e) {
      setEstadoNfc(`${t('error')} (${e?.name || 'NFC'})`)
    }
  }

  return (
    <Card className="flex flex-col gap-4">
      <div id="tarjetas" className="scroll-mt-24">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-900"><Icon name="nfc" /> {t('aj_tarjetas')}</h2>
        <p className="mt-1 text-sm text-slate-600">{t('aj_tarjetas_sub')}</p>
      </div>
      <Field label={t('foco_lugar')}>
        <input className={inputClass} maxLength={40} value={lugar} onChange={(e) => setLugar(e.target.value)} />
      </Field>

      {nfcDisponible ? (
        <>
          <Button onClick={grabar}><Icon name="nfc" /> {t('aj_grabar_nfc')}</Button>
          {estadoNfc && <p className="rounded-2xl bg-mint-50 p-3 text-sm font-semibold text-mint-700" role="status">{estadoNfc}</p>}
        </>
      ) : (
        <div className="rounded-2xl bg-sand-100 p-4 text-sm text-sand-700">
          <p>{t('aj_nfc_no')}</p>
          <code className="mt-2 block break-all rounded-xl bg-white p-2 text-xs text-ink">{enlaceNfc}</code>
          <Button variant="ghost" className="mt-2 min-h-10 px-3 text-sm" onClick={() => navigator.clipboard?.writeText(enlaceNfc)}>Copiar / Copy</Button>
        </div>
      )}

      <div className="flex flex-col items-center gap-3 rounded-3xl bg-brand-50 p-4 sm:flex-row">
        {qr && <img src={qr} alt="QR" className="h-40 w-40 rounded-2xl bg-white p-2" />}
        <div className="flex flex-1 flex-col gap-2 text-center sm:text-left">
          <p className="flex items-center justify-center gap-2 font-display font-bold text-brand-900 sm:justify-start"><Icon name="qr" /> QR</p>
          <p className="break-all text-xs text-slate-600">{enlaceQr}</p>
          {qr && (
            <a href={qr} download={`focoya-qr-${lugar.trim() || 'lugar'}.png`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand-600 px-5 font-display font-semibold text-white">
              <Icon name="download" size={18} /> {t('aj_descargar_qr')}
            </a>
          )}
        </div>
      </div>
    </Card>
  )
}

export default function Ajustes() {
  const { t, idioma, setIdioma } = useT()
  const { perfil, salir } = useAuth()
  const [permiso, setPermiso] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')
  const grupoA = perfil?.grupo === 'A' || perfil?.rol === 'investigador'

  const pedirPermiso = async () => {
    if (typeof Notification === 'undefined') return
    setPermiso(await Notification.requestPermission())
  }

  return (
    <div className="flex flex-col gap-5">
      <PageTitle>{t('aj_titulo')}</PageTitle>

      <section className="flex items-center justify-between gap-3 rounded-3xl bg-brand-700 p-5 text-white">
        <div>
          <p className="text-sm text-brand-100">{t('inicio_tu_codigo')}</p>
          <p className="font-display text-2xl font-extrabold tracking-wide">{perfil?.codigo ?? '—'}</p>
        </div>
        <span className="rounded-full bg-brand-600 px-4 py-2 font-display font-bold">
          {perfil?.rol === 'investigador' ? t('nav_investigador') : perfil?.grupo ? `${t('inv_grupo')} ${perfil.grupo}` : '—'}
        </span>
      </section>

      <Card>
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-900"><Icon name="globe" /> {t('aj_idioma')}</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[['es', 'Español'], ['en', 'English'], ['qu', 'Runasimi']].map(([v, l]) => (
            <button key={v} onClick={() => setIdioma(v)} aria-pressed={idioma === v}
              className={`min-h-12 rounded-2xl font-display font-bold ${idioma === v ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>{l}</button>
          ))}
        </div>
        {idioma === 'qu' && <p className="mt-3 rounded-2xl bg-sand-100 p-3 text-sm text-sand-700">{t('aj_qu_aviso')}</p>}
      </Card>

      {grupoA && (
        <Card>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-900"><Icon name="bell" /> {t('aj_notif')}</h2>
          <p className="mt-1 text-sm text-slate-600">{t('aj_notif_nota')}</p>
          {permiso === 'granted'
            ? <p className="mt-3 font-semibold text-mint-700">✓ OK</p>
            : permiso !== 'unsupported' && <Button className="mt-3" variant="secondary" onClick={pedirPermiso}>{t('aj_notif_activar')}</Button>}
        </Card>
      )}

      {grupoA && <Tarjetas />}

      <Button variant="danger" onClick={salir}><Icon name="logout" /> {t('aj_salir')}</Button>
    </div>
  )
}
