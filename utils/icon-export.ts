import JSZip from 'jszip'
import { Buffer } from 'buffer'
// @ts-ignore
import UZIP from 'png2icons/lib/UZIP'
import { renderIcon } from './icon-canvas'

export const PNG_SIZES = {
  extension: [16, 48, 128],
  macos: [16, 32, 64, 128, 256, 512, 1024],
} as const

interface IconOptions {
  format: 'icns' | 'png-set'
  preset: keyof typeof PNG_SIZES
  rounded: boolean
  padding: boolean
}

export async function exportIcon(file: File, image: ImageBitmap, options: IconOptions, signal: AbortSignal) {
  if (options.format === 'icns') {
    const png = await renderIcon(image, 1024, options.padding ? 120 : 0, options.rounded)
    const buffer = Buffer.from(await png.arrayBuffer())
    Object.assign(window, { UZIP, Buffer, global: window })
    const png2icons = await import('png2icons')
    signal.throwIfAborted()
    const bytes = png2icons.createICNS(buffer, png2icons.BICUBIC, 0)
    return bytes ? new Blob([bytes as unknown as BlobPart], { type: 'application/x-icns' }) : null
  }

  const zip = new JSZip()
  const extension = options.preset === 'extension'
  if (extension) zip.file('icon.png', file)
  for (const size of PNG_SIZES[options.preset]) {
    signal.throwIfAborted()
    const blob = await renderIcon(image, size, 0, options.rounded)
    zip.file(extension ? `icon${size}.png` : `icon_${size}x${size}.png`, blob)
  }
  return zip.generateAsync({ type: 'blob' })
}
