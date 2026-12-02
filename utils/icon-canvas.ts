import { validImageDimensions } from './image-limits'

export async function renderIcon(image: ImageBitmap, innerSize: number, pad: number, withRoundedCorners: boolean) {
  const size = innerSize + 2 * pad
  if (!validImageDimensions(image.width, image.height) || !validImageDimensions(size, size)
    || !Number.isInteger(innerSize) || innerSize <= 0 || !Number.isInteger(pad) || pad < 0) {
    throw new Error('Invalid image or canvas dimensions')
  }
  const canvas = document.createElement('canvas')
  try {
    canvas.width = canvas.height = innerSize + 2 * pad
    if (canvas.width !== size || canvas.height !== size) throw new Error('Canvas allocation failed')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas context not available')
    const scale = Math.min(innerSize / image.width, innerSize / image.height)
    const w = image.width * scale
    const h = image.height * scale
    const x = pad + (innerSize - w) / 2
    const y = pad + (innerSize - h) / 2

    ctx.drawImage(image, x, y, w, h)

    if (withRoundedCorners) {
      ctx.globalCompositeOperation = 'destination-in'
      ctx.beginPath()
      const r = Math.min(w, h) * 0.2237
      ctx.moveTo(x + r, y)
      ctx.arcTo(x + w, y, x + w, y + h, r)
      ctx.arcTo(x + w, y + h, x, y + h, r)
      ctx.arcTo(x, y + h, x, y, r)
      ctx.arcTo(x, y, x + w, y, r)
      ctx.closePath()
      ctx.fillStyle = '#000000'
      ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Canvas to Blob failed')), 'image/png')
    })
  } finally {
    canvas.width = canvas.height = 0
  }
}
