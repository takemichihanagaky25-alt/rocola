# Rocola Billar: recuperación

Aplicación React + Vite con una cola compartida en Supabase y búsquedas en YouTube.
No tiene servidor propio ni utiliza Supabase Auth.

## 1. Base de datos necesaria

Necesitas **Supabase (PostgreSQL)** con una tabla **public.queue**.
El nombre del proyecto puede ser `rocola-billar`; es libre. No necesitas MySQL
ni crear una base llamada `queue`: ese es el nombre de la tabla.

- Si borraste solo la tabla, usa el mismo proyecto y conserva su URL y clave.
- Si borraste el proyecto entero, crea otro y reemplaza su URL y clave pública.
- Si está pausado, reactívalo.

En el [panel de Supabase](https://supabase.com/dashboard), abre el proyecto,
entra a **SQL Editor → New query**, pega TODO el contenido de
[supabase/restore.sql](supabase/restore.sql) y pulsa **Run**.
El script incluye tabla, índice, permisos, políticas RLS y Realtime.

| Columna | Tipo | Uso |
| --- | --- | --- |
| id | uuid, clave primaria automática | Identifica una entrada de la cola |
| video_id | text obligatorio | ID de YouTube de 11 caracteres |
| title | text obligatorio | Título |
| thumbnail | text obligatorio | URL de miniatura |
| played | boolean, predeterminado false | Pendiente o reproducido |
| created_at | timestamptz, predeterminado now() | Orden de llegada |

Es una reconstrucción compatible con el código, no una copia del esquema
original: el repositorio no contenía su SQL. No recupera canciones borradas.
Puedes repetir el script sin borrar filas si la tabla tiene esa estructura;
CREATE TABLE IF NOT EXISTS no migra tablas con otra estructura. Si reutilizas una
tabla con políticas adicionales, revísalas: las políticas permisivas se combinan.

Comprueba que **Data API** esté habilitada y `public` sea un esquema expuesto.
El script agrega `queue` a Realtime; el código también consulta cada tres segundos.

## 2. Variables de conexión

Ya hay un `.env.local` con las tres variables. Actualízalo si cambias de proyecto.
La plantilla `.env.example` contiene el formato sin credenciales reales:

```dotenv
VITE_SUPABASE_URL=https://TU_PROYECTO.supabase.co
VITE_SUPABASE_ANON_KEY=TU_CLAVE_PUBLICA_SUPABASE
VITE_YOUTUBE_API_KEY=TU_API_KEY_YOUTUBE
```

En Supabase, busca **Connect** o **Settings → API Keys**. Copia la URL HTTPS del
proyecto y su clave **publishable** (`sb_publishable_...`) o **anon** legacy.
El nombre de la variable se mantiene aunque uses publishable. No uses una cadena
de conexión PostgreSQL, `service_role`, `sb_secret_...` ni la contraseña de la base.
Las variables VITE se incorporan al navegador; los permisos y RLS protegen la base.

## 3. API de YouTube

No tienes que programar otra API. Para las búsquedas públicas del código actual
necesitas **YouTube Data API v3** habilitada y una **API key**, sin OAuth.

1. Abre [Google Cloud Console](https://console.cloud.google.com/) y crea o selecciona un proyecto.
2. En **APIs y servicios → Biblioteca**, busca **YouTube Data API v3** y habilítala.
3. En **APIs y servicios → Credenciales**, crea una **Clave de API**.
4. Edita la clave y en **Restricciones de API** permite solo **YouTube Data API v3**.
5. En **Restricciones de aplicaciones**, elige **Sitios web / Referentes HTTP** y agrega las direcciones desde las que abrirás la aplicación:

   ```text
   http://localhost:5173/*
   http://127.0.0.1:5173/*
   https://tu-dominio.com/*
   ```

   Reemplaza el dominio de ejemplo. Si usas otro puerto o entras desde el celular
   mediante la IP del PC, agrega también esa dirección y puerto.
6. Pega la clave en `VITE_YOUTUBE_API_KEY` de `.env.local` y reinicia Vite.

Borrar Supabase no borra la clave de Google. Si conservas el proyecto de Google,
la API habilitada y una clave válida, puedes reutilizarla. Consulta sus límites
y consumo en **Cuotas** de Google Cloud.

`Search.jsx` ya hace búsquedas con `youtube/v3/search`. El reproductor usa
`react-youtube` y el reproductor integrado de YouTube; la clave es para la búsqueda.
Si la web está publicada, actualiza también las variables del alojamiento y
vuelve a compilar y desplegar. Editar `.env.local` no cambia una web ya publicada.

## 4. Arrancar y verificar

Con Node.js compatible con Vite y npm instalados:

```powershell
npm install
npm run dev -- --host 0.0.0.0
```

Abre la URL que muestre Vite. Para entrar desde el celular, usa la URL **Network**
en la misma Wi-Fi. Si Windows solicita acceso de red, permite el servidor en tu
red privada y agrega esa URL a los referentes permitidos de Google.

1. Abre **Modo Cliente**, busca una canción y agrégala.
2. Revisa en **Table Editor → queue** que haya una fila con `played = false`.
3. En otra ventana, abre **Modo TV**. Su contraseña actual es `rocola2025`, definida en `src/components/TvLogin.jsx`.
4. Permite la reproducción de audio o pulsa reproducir si el navegador bloquea el inicio automático.
5. Al finalizar, la fila debe cambiar a `played = true` y desaparecer de la cola visible.

Usa una sola TV reproduciendo: el código no coordina varias TVs avanzando la misma cola.

## 5. Problemas detectados y diagnóstico

| Síntoma | Qué revisar |
| --- | --- |
| No conecta a Supabase | Proyecto activo, Internet, URL y clave del mismo proyecto |
| Tabla no encontrada / PGRST205 | Ejecutar el SQL en el proyecto correcto y exponer public en Data API |
| permission denied / 42501 / RLS | Ejecutar también los GRANT y las políticas, no solo CREATE TABLE |
| YouTube 400 | Clave mal copiada o inválida |
| YouTube 403 | API habilitada, restricciones y referentes; si dice quotaExceeded, revisar cuotas |
| La cola tarda | Revisar Realtime; el respaldo consulta cada tres segundos |
| Videos se saltan | Bloqueo de autoplay, conexión o restricciones del video |

Límites encontrados en el código:

- **La contraseña TV solo protege la interfaz.** Está en el navegador y no autentica
  en Supabase. Para compatibilidad, el SQL permite a visitantes leer y agregar
  canciones y cambiar `played` de false a true; solo concede actualizar esa columna.
  Restringir esa operación a una TV autorizada requiere autenticación real y adaptar
  las políticas. Cambiar la contraseña de la interfaz no basta.
- **El botón puede mostrar “agregada” aunque falle la inserción.** Search.jsx no
  espera la confirmación de handleAddSong. Confirma también la fila en la cola o tabla.
- **El reproductor salta videos que no arrancan en ocho segundos.** Puede afectar a
  conexiones lentas o reproducción automática bloqueada. La clave de búsqueda no
  corrige estos bloqueos ni las restricciones de inserción del propietario del video.
- Solo hay una cola global. No existen tablas de usuarios, locales, pagos ni música.

La compilación `npm run build` pasó en la revisión. `npm run lint` terminó con una
advertencia existente en App.jsx sobre setState dentro de un efecto.
Tras configurar las credenciales locales, la consulta de lectura a `queue` en
Supabase respondió HTTP 200 y una búsqueda real en YouTube respondió HTTP 200
con un resultado. No se ejecutó el SQL en una base remota. La prueba completa de
agregar y reproducir una canción queda pendiente de seguir la sección 4.

## Fuentes oficiales

- [Claves de Supabase](https://supabase.com/docs/guides/api/api-keys)
- [Permisos y RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Realtime](https://supabase.com/docs/guides/realtime/postgres-changes)
- [Primeros pasos con YouTube Data API](https://developers.google.com/youtube/v3/getting-started)
- [Restricciones de claves de Google](https://cloud.google.com/api-keys/docs/add-restrictions-api-keys)
