/** Owns one oriented bitmap and serializes decoding across rapid selections. */
export function createImageDecoder() {
  let bitmap: ImageBitmap | null = null
  let generation = 0
  let pending: Promise<void> = Promise.resolve()
  let disposed = false

  function clear() {
    generation++
    bitmap?.close()
    bitmap = null
  }

  async function decode(file: Blob): Promise<ImageBitmap | null> {
    const current = ++generation
    const previous = pending
    let release!: () => void
    pending = new Promise<void>((resolve) => { release = resolve })
    await previous
    try {
      if (disposed || current !== generation) return null
      bitmap?.close()
      bitmap = null
      const decoded = await createImageBitmap(file, { imageOrientation: 'from-image' })
      if (disposed || current !== generation) {
        decoded.close()
        return null
      }
      bitmap = decoded
      return decoded
    } finally {
      release()
    }
  }

  return { decode, clear, invalidate() { generation++ }, dispose() { disposed = true; clear() } }
}
