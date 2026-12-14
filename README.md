# FocoYa — aplicación web

Web responsiva (pensada primero para celular) del proyecto **“Efecto de una aplicación móvil en la distracción digital de estudiantes de Ingeniería de Sistemas, UNSCH 2026”**.

**Tecnologías:** React 19 + Vite 8 + Tailwind CSS 4 · Supabase (autenticación y base de datos Postgres) · Vercel (hosting y función del asistente de IA).

---

## 1. Qué incluye

| Módulo | Qué hace |
|---|---|
| Inicio | Código del participante, botón para empezar a concentrarse, resumen de la semana (sesiones, minutos de foco, salidas por hora) y próximas entregas. |
| Tareas | Crear, editar, completar y eliminar tareas por curso, con fecha límite, prioridad y estado. Botón “Dividir en pasos”. |
| Foco | Sesión de 25, 50 o 90 min con cuenta regresiva, pantalla encendida (Wake Lock) y conteo de **salidas de la app** (≥ 3 s fuera = 1 interrupción). |
| Tarjeta NFC / QR | Graba la tarjeta NFC desde Chrome en Android o descarga un QR. Al tocar la tarjeta se abre `/foco/iniciar` y la sesión empieza sola. |
| Bitácora | Historial de sesiones con origen (NFC, QR o manual), minutos activos y salidas. Exporta CSV. |
| Cuestionario | Medición inicial y final (ítems D1–D6, escala 0–4). El puntaje 0–100 se calcula en la base de datos. |
| Asistente | Divide una tarea grande en pasos con IA (Claude). Sin clave de IA funciona en “modo básico”. |
| Ajustes | Idioma (español, inglés; quechua en revisión), recordatorios, tarjeta NFC/QR y cierre de sesión. |
| Panel del investigador | Resumen por código (sin nombres), promedios por grupo y CSV para el análisis. |

**Grupo B** (comparación) solo ve el cuestionario y los ajustes. **Grupo A** ve toda la aplicación.

### Límites honestos de una página web
- Una web **no puede activar “No molestar”** del celular: la app muestra cómo activarlo.
- Los “desbloqueos” se aproximan con las **salidas de la app** durante la sesión.
- Grabar NFC desde el navegador solo funciona en **Chrome para Android**. En iPhone u otros navegadores se usa la app *NFC Tools* (enlace que muestra Ajustes) o el QR.
- Los recordatorios llegan **mientras FocoYa está abierta** en el navegador.

---

## 2. Probar en tu computadora

Requisitos: **Node.js 20.19 o superior**.

```bash
npm install
cp .env.example .env.local     # luego completa los valores (paso 3.4)
npm run dev                    # abre http://localhost:5173
```

Para probar en el celular dentro de la misma red Wi-Fi: `npm run dev -- --host` y abre la IP que muestra la terminal. (NFC y Wake Lock necesitan HTTPS, así que pruébalos ya desplegado en Vercel.)

---

## 3. Base de datos en Supabase

1. Entra a <https://supabase.com>, crea una cuenta y pulsa **New project**. Elige la región más cercana (por ejemplo, *South America (São Paulo)*), pon una contraseña a la base de datos y espera a que termine.
2. Ve a **SQL Editor → New query**, pega todo el contenido de `supabase/schema.sql` y pulsa **Run**. Debe decir *Success*. Esto crea las tablas, las reglas de seguridad (RLS), el cálculo del puntaje y la vista del investigador.
3. En **Authentication → Sign In / Providers → Email**, deja activado *Email*. Para pruebas rápidas puedes desactivar *Confirm email*; para el estudio real déjalo activado.
4. En **Project Settings → API** (o *Connect*), copia:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public key** (o *publishable key*) → `VITE_SUPABASE_ANON_KEY`

   Nunca uses la clave `service_role` en el frontend.

---

## 4. Subir el código a GitHub

```bash
git init
git add .
git commit -m "FocoYa web"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/focoya.git
git push -u origin main
```

(El archivo `.gitignore` ya evita subir `node_modules`, `dist` y `.env.local`.)

---

## 5. Desplegar en Vercel

1. Entra a <https://vercel.com> con tu cuenta de GitHub → **Add New… → Project** → elige el repositorio `focoya` → **Import**.
2. *Framework Preset*: **Vite** (lo detecta solo). Build: `npm run build`. Output: `dist`.
3. En **Environment Variables** agrega:

   | Variable | Valor | Obligatoria |
   |---|---|---|
   | `VITE_SUPABASE_URL` | Project URL de Supabase | Sí |
   | `VITE_SUPABASE_ANON_KEY` | anon public key | Sí |
   | `ANTHROPIC_API_KEY` | clave de <https://console.anthropic.com> | No (sin ella el asistente usa el modo básico) |
   | `ANTHROPIC_MODEL` | `claude-haiku-5-5` | No |

   `ANTHROPIC_API_KEY` **no** lleva el prefijo `VITE_`: así queda solo en el servidor (`api/asistente.js`) y nunca llega al navegador.
4. Pulsa **Deploy**. Obtendrás una dirección como `https://focoya.vercel.app`.
5. Vuelve a Supabase → **Authentication → URL Configuration**:
   - **Site URL**: `https://focoya.vercel.app`
   - **Redirect URLs**: agrega `https://focoya.vercel.app/**`

   Así los correos de confirmación regresan a tu app.

Cada vez que hagas `git push`, Vercel vuelve a desplegar automáticamente. Si cambias una variable de entorno, haz **Redeploy**.

---

## 6. Preparar el estudio

1. Crea tu propia cuenta en la app y vuélvete investigador. En Supabase → **SQL Editor**:
   ```sql
   update public.profiles set rol = 'investigador'
   where id = (select id from auth.users where email = 'TU_CORREO@ejemplo.com');
   ```
   Cierra sesión y vuelve a entrar: aparecerá **Investigador** en el menú.
2. Cada estudiante se registra y acepta el consentimiento; la app le asigna un código como `FY-7K2QD`.
3. Asigna los grupos según tu diseño (60 en A, 55 en B):
   ```sql
   update public.profiles set grupo = 'A' where codigo in ('FY-7K2QD', 'FY-...');
   update public.profiles set grupo = 'B' where codigo in ('FY-...', 'FY-...');
   ```
   Los participantes no pueden cambiar su propio grupo ni rol (lo impide un trigger).
4. **Tarjetas NFC** (NTAG213/215): en Chrome para Android abre *Ajustes → Tarjeta NFC y código QR*, escribe el lugar (por ejemplo, *Escritorio*) y pulsa **Grabar tarjeta NFC**. Alternativa: copia el enlace y grábalo con la app *NFC Tools* (“Escribir → URL”). Para quien no tenga NFC, descarga e imprime el **QR**.
5. Semana 0: todos responden la **Medición inicial**. Semana 8: todos responden la **Medición final**.
6. Descarga los datos en **Investigador → Descargar CSV** (código, grupo, puntaje pre/post, cambio, sesiones NFC/QR, minutos de foco, salidas por hora). O en Supabase → *Table Editor* → exportar CSV.

---

## 7. Estructura del proyecto

```
focoya/
├── api/asistente.js          # Función de Vercel: asistente de IA (clave solo en servidor)
├── public/                   # Ícono y manifest (se puede “Agregar a pantalla de inicio”)
├── supabase/schema.sql       # Tablas, RLS, triggers y vista del investigador
├── src/
│   ├── components/           # Layout (barra inferior en móvil, lateral en escritorio), UI, íconos
│   ├── lib/                  # supabase, auth, i18n (es/en/qu), foco (sesiones), datos, utilidades
│   ├── pages/                # Inicio, Tareas, Foco, IniciarFoco, Bitácora, Cuestionario, Asistente, Ajustes, Más, Investigador
│   ├── App.jsx               # Rutas, consentimiento, grupos y efectos globales
│   └── main.jsx
├── vercel.json               # Redirige rutas de la SPA a index.html (excepto /api)
└── .env.example
```

## 8. Privacidad

- No se guardan nombres: cada persona aparece con un código `FY-XXXXX`.
- La app **no lee** mensajes, notificaciones ni otras aplicaciones; solo registra el inicio, fin y salidas de sus propias sesiones.
- Con RLS, cada estudiante solo ve sus propios datos; el investigador solo puede leer.

## 9. Quechua

El diccionario `qu` en `src/lib/i18n.jsx` está vacío a propósito: mientras no lo revise un hablante nativo, la app muestra español. Para añadirlo, copia las claves de `es` dentro de `qu` y tradúcelas.

## 10. Problemas frecuentes

| Problema | Solución |
|---|---|
| Pantalla “Falta configurar Supabase” | Faltan `VITE_SUPABASE_URL` o `VITE_SUPABASE_ANON_KEY` (en `.env.local` o en Vercel; luego *Redeploy*). |
| El correo de confirmación abre `localhost` | Configura *Site URL* y *Redirect URLs* (paso 5.5). |
| 404 al recargar `/tareas` en Vercel | Verifica que `vercel.json` esté en la raíz del repositorio. |
| El asistente dice “modo básico” | Falta `ANTHROPIC_API_KEY` en Vercel o la clave no tiene saldo. |
| No aparece “Grabar tarjeta NFC” | Usa Chrome en Android con NFC activado, o la app *NFC Tools*. |
