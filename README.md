# Chicago Utopia Studio — reservas

Web app de reservas para **Chicago Barber Studio** (Duitama) y **Utopía Barber Studio** (Cerinza).
Funciona en PC y en celular, se instala como app (PWA) y está lista para empaquetarse con Capacitor
para App Store / Google Play.

- **Clientes** (`/`): ven servicios y precios, reservan en 5 pasos, reciben comprobante, lo envían por WhatsApp,
  lo agregan al calendario y lo pueden cancelar desde “Mis turnos”.
- **Panel del equipo** (`/admin`): cada barbero entra con su correo y contraseña y ve **solo su agenda y sus
  clientes**; marca atendido / no vino / cancelado, llama y escribe por WhatsApp con mensajes listos.
- **Jefe**: ve todo (las dos sedes, todos los barberos, caja del día) y en **Equipo** añade, desactiva o
  elimina barberos y decide en qué sede atiende cada uno.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173 (y en tu red local, para probar en el celular)
npm run build      # genera /dist listo para publicar
npm run preview    # sirve /dist localmente
npm run icons      # regenera íconos a partir de public/icon.svg
node scripts/optimize-images.mjs <carpeta>   # convierte fotos a WebP en public/img
```

### Modo demo vs. modo real

Sin configuración la app corre en **modo demo**: todo se guarda en el navegador y trae cuentas de prueba
(`jefe@demo.co / jefe1234`, `owen@demo.co / barbero123`). Sirve para mostrarla, **no para clientes reales**.

## Conectar Supabase (modo real)

1. Crea un proyecto gratis en [supabase.com](https://supabase.com) (región São Paulo, la más cercana).
2. **SQL Editor → New query**: pega todo [`supabase/schema.sql`](supabase/schema.sql) y dale **Run**.
3. **Authentication → Sign In / Providers → Email**: deja **Confirm email** activado (cada barbero confirma su cuenta
   desde el correo que le llega). En **Authentication → URL Configuration** pon en *Site URL* la dirección de la página
   publicada y agrega `http://localhost:5173/**` en *Redirect URLs* para pruebas.
   Ojo: el correo que trae Supabase de fábrica solo envía unos pocos mensajes por hora y solo a correos del equipo del
   proyecto. Para barberos reales configura un SMTP propio en **Authentication → Emails → SMTP Settings**
   (por ejemplo Resend, gratis hasta 3.000 correos al mes).
4. **Authentication → Users → Add user**: crea la cuenta del jefe (marca *Auto Confirm User*) y luego en el
   SQL Editor ejecuta (cambiando nombre y correo):
   ```sql
   insert into public.staff (id, name, email, role)
   select id, 'Nombre del jefe', email, 'owner' from auth.users where email = 'correo-del-jefe@ejemplo.com';
   ```
5. Copia `.env.example` como `.env.local` y pon el *Project URL* y la clave **publishable** (`sb_publishable_…`, o la antigua *anon key*).
   Nunca uses la clave **secret** (`sb_secret_…`) en la página.
6. `npm run dev`, entra a `/admin` con la cuenta del jefe y crea a los barberos desde **Equipo**.

**¿Ya tenías la base creada antes de las reseñas?** Corre una vez [`supabase/actualizacion-1.sql`](supabase/actualizacion-1.sql)
en el SQL Editor: agrega las reseñas y hace que eliminar un barbero libere su correo. (Una base nueva no lo necesita:
`schema.sql` ya lo trae.)

Seguridad: las reglas RLS de la base de datos hacen que un barbero solo pueda leer y cambiar **sus** turnos,
y solo el jefe puede tocar el equipo. Los clientes no tienen cuenta: reservan por funciones del servidor que
no exponen datos de otros clientes y que impiden que dos personas tomen la misma hora.

## Estructura

| Ruta | Qué es |
| --- | --- |
| `src/data/salon.ts` | Sedes, horarios, servicios y precios. **Aquí se editan los precios.** |
| `src/lib/api/` | Datos: `local.ts` (demo), `supabase.ts` (real), misma interfaz en `types.ts`. |
| `src/pages/` | Sitio público: inicio, reserva, confirmación, mis turnos. |
| `src/admin/` | Panel: ingreso, agenda, clientes, equipo, cuenta. |
| `supabase/schema.sql` | Tablas, permisos y funciones de la base de datos. |
| `public/img/` | Fotos optimizadas (Unsplash, licencia libre) y logos de las sedes. |

## Publicar

Cualquier hosting estático sirve (Vercel, Netlify, Cloudflare Pages). Ya incluye `vercel.json` y
`public/_redirects`. En el hosting agrega las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.

## Llevarla a App Store / Play Store

```bash
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "Chicago Utopia" co.chicagoutopia.app --web-dir dist
npm run build && npx cap add android && npx cap add ios
npx cap open android   # Android Studio
npx cap open ios       # Xcode (requiere Mac)
```

## Pendiente

- [ ] Fotos reales del local, de los barberos y de sus trabajos (hoy son fotos libres de Unsplash)
- [ ] Que el barbero pueda agendar turnos a mano (clientes que llaman o llegan sin cita) y bloquear horas
- [ ] Recordatorios automáticos por WhatsApp (requiere WhatsApp Business API)
- [ ] Enlace de Instagram
- [ ] Duración real del Combo Oro en Duitama (en AgendaPro no aparece; se puso 1 h 30 min)
