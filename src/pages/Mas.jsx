import { Link } from 'react-router-dom'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { PageTitle } from '../components/ui'
import Icon from '../components/Icon'

export default function Mas() {
  const { t } = useT()
  const { perfil } = useAuth()
  const items = [
    { to: '/cuestionario', icon: 'form', label: t('nav_cuestionario') },
    { to: '/asistente', icon: 'spark', label: t('nav_asistente') },
    { to: '/ajustes', icon: 'gear', label: t('nav_ajustes') },
  ]
  if (perfil?.rol === 'investigador') items.push({ to: '/investigador', icon: 'chart', label: t('nav_investigador') })

  return (
    <div>
      <PageTitle>{t('nav_mas')}</PageTitle>
      <ul className="flex flex-col gap-3">
        {items.map((x) => (
          <li key={x.to}>
            <Link to={x.to} className="flex min-h-16 items-center gap-4 rounded-3xl border border-brand-100 bg-white px-5 font-display text-lg font-semibold text-brand-900 hover:bg-brand-50">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600"><Icon name={x.icon} /></span>
              {x.label}
              <span className="ml-auto text-brand-300" aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
