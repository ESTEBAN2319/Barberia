// Datos fijos del negocio (sedes, horarios, servicios y precios), tomados
// de la agenda de AgendaPro en dic-2026. Los barberos NO están aquí:
// los administra el jefe desde el panel (/admin/equipo).

export type BranchId = 'chicago' | 'utopia'

export interface Hours {
  /** 0 = domingo … 6 = sábado. [apertura, cierre] en "HH:MM". null = cerrado */
  [day: number]: [string, string] | null
}

export interface Branch {
  id: BranchId
  name: string
  short: string
  city: string
  address: string
  whatsapp: string
  /** Ficha del negocio en Google Maps: el pin y la ruta van al local, no a una dirección adivinada. */
  maps: { name: string; placeId: string; lat: number; lng: number }
  hours: Hours
  blurb: string
  /** Imagen de marca de la sede */
  logo: string
}

export interface Service {
  id: string
  name: string
  /** minutos */
  duration: number
  /** COP. null = se cotiza */
  price: number | null
  description?: string
  category: string
}

const WHATSAPP = '573059014653'

export const branches: Branch[] = [
  {
    id: 'chicago',
    name: 'Chicago Barber Studio',
    short: 'Chicago',
    city: 'Duitama',
    address: 'Calle 15 # 12-57',
    whatsapp: WHATSAPP,
    maps: { name: 'Chicago Barber estudio', placeId: 'ChIJ02NVKAA_ao4RIPAd7PK81XM', lat: 5.8296469, lng: -73.035309 },
    hours: {
      0: ['10:00', '18:00'],
      1: ['09:00', '19:00'],
      2: ['09:00', '19:00'],
      3: ['09:00', '19:00'],
      4: ['09:00', '19:00'],
      5: ['09:00', '19:00'],
      6: ['09:00', '19:00'],
    },
    blurb: 'Cortes, barba y rituales en pleno centro de Duitama.',
    logo: '/img/sede-chicago-800.webp',
  },
  {
    id: 'utopia',
    name: 'Utopía Barber Studio',
    short: 'Utopía',
    city: 'Cerinza',
    address: 'Calle 6 # 7-35',
    whatsapp: WHATSAPP,
    maps: { name: 'Utopía barbería estudio', placeId: 'ChIJ1WC3gyg7ao4R_gaixbJnjx4', lat: 5.9554424, lng: -72.949485 },
    hours: {
      0: ['12:00', '19:00'],
      1: ['10:00', '20:00'],
      2: ['10:00', '20:00'],
      3: ['10:00', '20:00'],
      4: ['10:00', '20:00'],
      5: ['10:00', '20:00'],
      6: ['10:00', '20:00'],
    },
    blurb: 'Barbería, color, uñas, servicios para dama y tatuaje.',
    logo: '/img/sede-utopia-800.webp',
  },
]

const chicagoServices: Service[] = [
  { id: 'c-corte', category: 'Individual', name: 'Corte', duration: 45, price: 20000, description: 'Corte adaptado a tu estilo personal.' },
  { id: 'c-corte-nino', category: 'Individual', name: 'Corte para niño', duration: 45, price: 18000 },
  { id: 'c-barba-trad', category: 'Individual', name: 'Barba tradicional', duration: 10, price: 10000 },
  { id: 'c-barba-ritual', category: 'Individual', name: 'Barba ritual', duration: 15, price: 15000, description: 'Vapor de ozono para abrir poros y ablandar el vello, cerramos con masaje y aceites esenciales.' },
  { id: 'c-cejas', category: 'Individual', name: 'Cejas', duration: 5, price: 5000, description: 'Limpieza y simetría respetando la forma natural.' },
  { id: 'c-lavado', category: 'Individual', name: 'Lavado capilar', duration: 10, price: 7000, description: 'Shampoo profesional y masaje que activa la circulación del cuero cabelludo.' },

  { id: 'c-combo-estilo', category: 'Combos', name: 'Combo Estilo', duration: 50, price: 22000, description: 'Corte + cejas.' },
  { id: 'c-combo-higiene', category: 'Combos', name: 'Combo Higiene', duration: 55, price: 25000, description: 'Corte + lavado. Sales limpio, peinado y fresco.' },
  { id: 'c-combo-trio', category: 'Combos', name: 'Combo Trío', duration: 65, price: 27000, description: 'Corte + barba + cejas. Definición completa del rostro.' },
  { id: 'c-combo-fresh', category: 'Combos', name: 'Combo Fresh', duration: 70, price: 28000, description: 'Corte + barba + lavado.' },
  { id: 'c-combo-express', category: 'Combos', name: 'Combo Express', duration: 55, price: 29000, description: 'Corte + barba tradicional, para el que anda con la agenda apretada.' },
  { id: 'c-combo-ritual', category: 'Combos', name: 'Combo Ritual', duration: 60, price: 30000, description: 'Corte + barba ritual con vapor de ozono.' },
  { id: 'c-combo-oro', category: 'Combos', name: 'Combo Oro', duration: 90, price: 35000, description: 'Corte, barba, cejas, shampoo, triple mascarilla facial a elección y masaje relajante.' },
]

const utopiaServices: Service[] = [
  { id: 'u-corte', category: 'Individual', name: 'Corte hombre', duration: 50, price: 22000, description: 'Corte adaptado a tu estilo personal.' },
  { id: 'u-corte-nino', category: 'Individual', name: 'Corte para niño', duration: 40, price: 20000 },
  { id: 'u-barba-ritual', category: 'Individual', name: 'Barba ritual', duration: 20, price: 14000, description: 'Perfilado y diseño con aceites hidratantes y masaje.' },
  { id: 'u-cejas', category: 'Individual', name: 'Cejas', duration: 5, price: 4000 },
  { id: 'u-lavado', category: 'Individual', name: 'Lavado / shampoo', duration: 10, price: 5000 },
  { id: 'u-asesoria', category: 'Individual', name: 'Asesoría de imagen', duration: 20, price: 15000, description: 'Análisis de rostro y tipo de cabello para sugerir el corte que más te favorece.' },

  { id: 'u-combo-estilo', category: 'Combos caballero', name: 'Combo Estilo', duration: 55, price: 24000, description: 'Corte + cejas.' },
  { id: 'u-combo-higiene', category: 'Combos caballero', name: 'Combo Higiene', duration: 40, price: 24000, description: 'Corte + lavado.' },
  { id: 'u-combo-express', category: 'Combos caballero', name: 'Combo Express', duration: 40, price: 26000, description: 'Corte + barba tradicional.' },
  { id: 'u-combo-ritual', category: 'Combos caballero', name: 'Combo Ritual', duration: 50, price: 29000, description: 'Corte + barba con aceites y masaje.' },
  { id: 'u-combo-fresh', category: 'Combos caballero', name: 'Combo Fresh', duration: 60, price: 30000, description: 'Corte + barba + lavado.' },
  { id: 'u-combo-trio', category: 'Combos caballero', name: 'Combo Trío', duration: 50, price: 30000, description: 'Corte + barba + cejas.' },
  { id: 'u-combo-oro', category: 'Combos caballero', name: 'Combo Oro', duration: 60, price: 35000, description: 'Corte, barba, cejas, shampoo, triple mascarilla facial y masaje.' },

  { id: 'u-dama-corte', category: 'Dama', name: 'Corte para dama', duration: 30, price: 20000, description: 'Corte o despunte con textura y movimiento.' },
  { id: 'u-dama-cepillado', category: 'Dama', name: 'Cepillado', duration: 55, price: 26000 },
  { id: 'u-dama-alisado', category: 'Dama', name: 'Alisado con plancha', duration: 40, price: 24000 },
  { id: 'u-dama-express', category: 'Dama', name: 'Combo Express dama', duration: 60, price: 30000, description: 'Cepillado + alisado.' },
  { id: 'u-dama-glam', category: 'Dama', name: 'Combo Glam', duration: 75, price: 34000, description: 'Lavado + cepillado + plancha.' },
  { id: 'u-dama-repol', category: 'Dama', name: 'Repolarización en tijera', duration: 45, price: 35000, description: 'Planchado + corte para eliminar puntas abiertas.' },
  { id: 'u-dama-renov', category: 'Dama', name: 'Combo Renovación', duration: 85, price: 44000, description: 'Corte + lavado + cepillado + plancha.' },
  { id: 'u-depilacion', category: 'Dama', name: 'Depilación cera (cejas + bozo)', duration: 5, price: 10000 },
  { id: 'u-unas-trad', category: 'Dama', name: 'Uñas tradicional', duration: 45, price: 18000 },
  { id: 'u-unas-semi', category: 'Dama', name: 'Uñas semipermanente', duration: 60, price: 30000 },

  { id: 'u-bano-color', category: 'Color y tratamientos', name: 'Baño de color', duration: 15, price: 8000, description: 'Tonalizador o matizante para intensificar el tinte.' },
  { id: 'u-tintes', category: 'Color y tratamientos', name: 'Tintes y mechas', duration: 120, price: null, description: 'Rayitos sutiles o mechones fantasía. Se cotiza según el trabajo.' },
  { id: 'u-keratina', category: 'Color y tratamientos', name: 'Keratina', duration: 120, price: null, description: 'Se cotiza según largo y cantidad de cabello.' },

  { id: 'u-tattoo', category: 'Tattoo', name: 'Sesión de tatuaje (+20 cm)', duration: 240, price: null, description: 'Envía tu referencia por WhatsApp para cotizar tamaño, zona y tiempo.' },
]

export const servicesByBranch: Record<BranchId, Service[]> = {
  chicago: chicagoServices,
  utopia: utopiaServices,
}

export const getBranch = (id: BranchId) => branches.find((b) => b.id === id)!

/** Abre la ficha del local en Google Maps (fotos, reseñas, horario). */
export function mapsPlaceUrl(b: Branch): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.maps.name)}&query_place_id=${b.maps.placeId}`
}

/** Ruta desde donde esté la persona hasta el local. */
export function mapsDirectionsUrl(b: Branch): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${b.maps.lat},${b.maps.lng}&destination_place_id=${b.maps.placeId}`
}

/** Mapa incrustado con el pin en el local. */
export function mapsEmbedUrl(b: Branch): string {
  return `https://maps.google.com/maps?q=${b.maps.lat},${b.maps.lng}&z=17&hl=es&output=embed`
}
