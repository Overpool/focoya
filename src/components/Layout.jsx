import { NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { sesionActiva } from '../lib/foco'

function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-extrabold text-brand-700">
      <img src="/icon.svg" alt="" className="h-8 w-8" />
      FocoYa
    </span>
  )
}

export default function Layout() {
  const { t } = useT()
  const { perfil } = useAuth()
  const grupoB = perfil?.grupo === 'B'
  const investigador = perfil?.rol === 'investigador'
  const activa = sesionActiva()

  const completo = [
    { to: '/', icon: 'home', label: t('nav_inicio'), end: true },
    { to: '/tareas', icon: 'tasks', label: t('nav_tareas') },
    { to: '/foco', icon: 'focus', label: t('nav_foco'), destacado: true },
    { to: '/bitacora', icon: 'log', label: t('nav_bitacora') },
    { to: '/asistente', icon: 'spark', label: t('nav_asistente'), soloEscritorio: true },
    { to: '/cuestionario', icon: 'form', label: t('nav_cuestionario'), soloEscritorio: true },
    { to: '/ajustes', icon: 'gear', label: t('nav_ajustes'), soloEscritorio: true },
    { to: '/mas', icon: 'more', label: t('nav_mas'), soloMovil: true },
  ]
  const reducido = [
    { to: '/cuestionario', icon: 'form', label: t('nav_cuestionario'), end: true },
    { to: '/ajustes', icon: 'gear', label: t('nav_ajustes') },
  ]
  let items = grupoB ? reducido : completo
  if (investigador) items = [...items.filter((i) => !i.soloMovil), { to: '/investigador', icon: 'chart', label: t('nav_investigador'), soloEscritorio: true }, ...items.filter((i) => i.soloMovil)]

  const claseLateral = ({ isActive }) =>
    `flex min-h-12 items-center gap-3 rounded-2xl px-4 font-display text-[15px] font-semibold transition-colors ${
      isActive ? 'bg-brand-600 text-white' : 'text-brand-900 hover:bg-brand-50'
    }`

  return (
    <div className="min-h-full lg:flex">
      {/* Barra lateral (escritorio) */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-2 border-r border-brand-100 bg-white p-5 lg:flex">
        <div className="mb-6 px-2"><Logo /></div>
        <nav className="flex flex-col gap-1" aria-label="Principal">
          {items.filter((i) => !i.soloMovil).map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={claseLateral}>
              <Icon name={i.icon} /> {i.label}
            </NavLink>
          ))}
        </nav>
        {perfil?.codigo && (
          <p className="mt-auto rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-900">
            {t('inicio_tu_codigo')}: <strong className="font-display">{perfil.codigo}</strong>
          </p>
        )}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior (móvil) */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-brand-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <Logo />
          {perfil?.codigo && <span className="rounded-full bg-brand-50 px-3 py-1 font-display text-xs font-bold text-brand-700">{perfil.codigo}</span>}
        </header>

        {activa && !grupoB && (
          <NavLink to="/foco" className="flex items-center justify-center gap-2 bg-mint-500 px-4 py-2 text-sm font-bold text-brand-900">
            <Icon name="moon" size={16} /> {t('foco_titulo')} · {t('nav_foco')}
          </NavLink>
        )}

        <main className="pb-safe mx-auto w-full max-w-3xl flex-1 px-4 pt-5 sm:px-6 lg:pt-10">
          <Outlet />
        </main>

        {/* Navegación inferior (móvil y tableta) */}
        <nav aria-label="Principal" className="bottom-safe fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-white lg:hidden">
          <ul className="mx-auto flex max-w-xl items-end justify-around px-2 pt-1.5">
            {items.filter((i) => !i.soloEscritorio).map((i) => (
              <li key={i.to} className="flex-1">
                <NavLink to={i.to} end={i.end}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold ${
                      i.destacado ? '' : isActive ? 'text-brand-600' : 'text-slate-500'
                    }`}>
                  {({ isActive }) => i.destacado ? (
                    <>
                      <span className={`-mt-6 flex h-14 w-14 items-center justify-center rounded-full shadow-lg ${isActive ? 'bg-brand-700' : 'bg-brand-600'} text-white`}>
                        <Icon name={i.icon} size={26} />
                      </span>
                      <span className="text-brand-700">{i.label}</span>
                    </>
                  ) : (
                    <>
                      <Icon name={i.icon} size={24} stroke={isActive ? 2.4 : 2} />
                      {i.label}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  )
}
