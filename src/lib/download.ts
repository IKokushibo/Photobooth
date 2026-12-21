function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('could not encode the strip'))
    }, 'image/png')
  })
}

function fileName(): string {
  const now = new Date()
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('')
  return `photostrip-${stamp}.png`
}

function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

// a download on a phone lands in files, not the camera roll. the share sheet is
// the only way to the camera roll from the browser, and its "save image" puts
// the strip straight into photos
function wantsShareSheet(): boolean {
  return canShareStrip() && window.matchMedia('(pointer: coarse)').matches
}

export type SavedTo = 'photos' | 'downloads' | 'cancelled'

export type SaveResult = { to: SavedTo; name: string; bytes: number }

// onStep is told which part of the save is under way: 1 while the image is
// encoded, 2 while it is handed to the device. the booth shows these as progress
export async function saveStrip(
  canvas: HTMLCanvasElement,
  onStep?: (step: 1 | 2) => void,
): Promise<SaveResult> {
  onStep?.(1)
  const blob = await canvasToBlob(canvas)
  const name = fileName()
  onStep?.(2)

  if (wantsShareSheet()) {
    const file = new File([blob], name, { type: 'image/png' })
    if (navigator.canShare({ files: [file] })) {
      try {
        // the file on its own: adding text to the share takes "save image" off
        // the sheet on ios
        await navigator.share({ files: [file] })
        return { to: 'photos', name, bytes: blob.size }
      } catch (error) {
        // backing out of the sheet is a decision, not a failure
        if (error instanceof Error && error.name === 'AbortError') {
          return { to: 'cancelled', name, bytes: blob.size }
        }
      }
    }
  }

  downloadBlob(blob, name)
  return { to: 'downloads', name, bytes: blob.size }
}

export function canShareStrip(): boolean {
  return typeof navigator.canShare === 'function' && typeof navigator.share === 'function'
}

export type Shared = 'shared' | 'cancelled' | 'unavailable'

export async function shareStrip(canvas: HTMLCanvasElement, text: string): Promise<Shared> {
  if (!canShareStrip()) return 'unavailable'
  const blob = await canvasToBlob(canvas)
  const file = new File([blob], fileName(), { type: 'image/png' })
  if (!navigator.canShare({ files: [file] })) return 'unavailable'
  try {
    await navigator.share({ files: [file], text })
    return 'shared'
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    return 'unavailable'
  }
}

// the plain download, for when sharing is not on offer at all
export async function downloadStrip(canvas: HTMLCanvasElement): Promise<void> {
  downloadBlob(await canvasToBlob(canvas), fileName())
}
