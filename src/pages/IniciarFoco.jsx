import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { iniciarSesion, sesionActiva } from '../lib/foco'
import { Spinner } from '../components/ui'
import { useT } from '../lib/i18n'

// Destino del enlace grabado en la tarjeta NFC o impreso como QR:
//   /foco/iniciar?origen=nfc&lugar=ESCRITORIO
export default function IniciarFoco() {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const { t } = useT()

  useEffect(() => {
    let vivo = true
    ;(async () => {
      if (!sesionActiva()) {
        await iniciarSesion({
          origen: params.get('origen') || 'qr',
          lugar: params.get('lugar') || '',
          minutos: Number(params.get('min')) || 25,
        })
      }
      if (vivo) navegar('/foco', { replace: true })
    })()
    return () => { vivo = false }
  }, [params, navegar])

  return <Spinner label={t('cargando')} />
}
