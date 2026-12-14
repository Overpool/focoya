export function formatoFecha(iso, idioma = 'es') {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleString(idioma === 'en' ? 'en-US' : 'es-PE', {
    weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

// "hoy", "mañana", "vencida" o null
export function etiquetaVencimiento(iso, t) {
  if (!iso) return null
  const d = new Date(iso)
  const ahora = new Date()
  if (d < ahora) return { texto: t('vencida'), tono: 'rojo' }
  const dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = (dia(d) - dia(ahora)) / 86400000
  if (diff === 0) return { texto: t('hoy'), tono: 'naranja' }
  if (diff === 1) return { texto: t('manana'), tono: 'naranja' }
  return null
}

// Para <input type="datetime-local">
export function aInputLocal(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export function descargarCSV(nombre, filas) {
  if (!filas.length) return
  const cols = Object.keys(filas[0])
  const esc = (v) => {
    if (v == null) return ''
    const s = String(v)
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = [cols.join(','), ...filas.map((f) => cols.map((c) => esc(f[c])).join(','))].join('\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export const minutosAHoras = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`)

export function urlInicioFoco(origen, lugar) {
  const u = new URL('/foco/iniciar', window.location.origin)
  u.searchParams.set('origen', origen)
  if (lugar) u.searchParams.set('lugar', lugar)
  return u.toString()
}
