/** Imagen de /public/img en dos tamaños (800 y 1600 px), generadas con scripts/optimize-images.mjs */
export default function Img({
  name,
  alt,
  sizes = '100vw',
  priority = false,
  className,
}: {
  name: string
  alt: string
  sizes?: string
  priority?: boolean
  className?: string
}) {
  return (
    <img
      className={className}
      src={`/img/${name}-800.webp`}
      srcSet={`/img/${name}-800.webp 800w, /img/${name}-1600.webp 1600w`}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
  )
}
