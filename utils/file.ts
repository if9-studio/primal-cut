export const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob)
  let link: HTMLAnchorElement | undefined
  try {
    link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
  } finally {
    try {
      link?.remove()
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 0)
    }
  }
}
