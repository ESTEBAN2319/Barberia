# Chicago Utopia Studio — reservas

Web app de reservas para **Chicago Barber Studio** (Duitama) y **Utopía Barber Studio** (Cerinza).
Funciona en PC y en celular, se puede instalar como app (PWA) y está lista para empaquetarse con Capacitor
para App Store / Google Play.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173 (y en tu red local, para probar en el celular)
npm run build      # genera /dist listo para publicar
npm run preview    # sirve /dist localmente
npm run icons      # regenera íconos a partir de public/icon.svg
```

## Estructura

| Ruta | Qué es |
| --- | --- |
| `src/data/salon.ts` | Sedes, horarios, servicios, precios y barberos. **Aquí se editan los precios.** |
| `src/lib/bookings.ts` | Guardado de citas. Hoy en el dispositivo (localStorage); es lo único a cambiar al conectar un backend. |
| `src/lib/slots.ts` | Cálculo de turnos libres según horario, duración y citas existentes. |
| `src/lib/share.ts` | Mensaje de WhatsApp y archivo de calendario (.ics). |
| `src/pages/` | Inicio, flujo de reserva, confirmación y Mis turnos. |

## Publicar

Cualquier hosting estático sirve (Vercel, Netlify, Cloudflare Pages). Ya incluye `vercel.json` y `public/_redirects`
para que las rutas funcionen al recargar.

## Llevarla a App Store / Play Store (más adelante)

```bash
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "Chicago Utopia" co.chicagoutopia.app --web-dir dist
npm run build && npx cap add android && npx cap add ios
npx cap open android   # Android Studio
npx cap open ios       # Xcode (requiere Mac)
```

## Pendiente

- [ ] Backend real (Supabase) para que el barbero vea todas las citas y no se crucen entre clientes
- [ ] Panel del barbero (agenda del día, bloquear horas, marcar asistencia)
- [ ] Nombres y fotos reales de los barberos, logo, fotos del local, Instagram
- [ ] Recordatorios automáticos por WhatsApp
- [ ] Duración real del Combo Oro en Duitama (en AgendaPro no aparece; se puso 1 h 30 min)
