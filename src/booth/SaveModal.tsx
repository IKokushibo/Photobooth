import { useEffect } from 'react'
import type { SaveResult } from '../lib/download'
import { STRIP } from '../lib/strip'

export const SAVE_STEPS = [
  'Developing the print',
  'Encoding the image',
  'Sending it to your device',
] as const

export type SaveProgress =
  | { status: 'working'; step: 0 | 1 | 2 }
  | { status: 'done'; result: SaveResult }
  | { status: 'error'; step: 0 | 1 | 2; message: string }

function megabytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function destinationLine(result: SaveResult): string {
  if (result.to === 'photos') return 'Sent to your photos'
  if (result.to === 'downloads') return 'Downloaded to your downloads folder'
  return 'Nothing was saved. The share sheet was closed.'
}

export function SaveModal({
  progress,
  onClose,
  onRetry,
}: {
  progress: SaveProgress
  onClose: () => void
  onRetry: () => void
}) {
  const working = progress.status === 'working'

  // escape closes the dialog once the save is over. while it runs the dialog
  // stays up, so a half-finished save can't be dismissed by accident
  useEffect(() => {
    if (working) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [working, onClose])

  const activeStep = progress.status === 'done' ? SAVE_STEPS.length : progress.step
  const percent =
    progress.status === 'done' ? 100 : Math.round((activeStep / SAVE_STEPS.length) * 100)

  return (
    <div className="modal-scrim" role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-modal-title"
        aria-busy={working}
      >
        <header className="modal-head">
          <h2 id="save-modal-title" className="modal-title">
            {progress.status === 'done' && progress.result.to === 'cancelled'
              ? 'Nothing was saved'
              : progress.status === 'done'
                ? 'Your strip is saved'
                : progress.status === 'error'
                  ? 'The save did not finish'
                  : 'Saving your strip'}
          </h2>
          <p className="modal-sub">
            {progress.status === 'working' && 'Hold on, this takes a moment.'}
            {progress.status === 'done' && destinationLine(progress.result)}
            {progress.status === 'error' && progress.message}
          </p>
        </header>

        <div
          className="modal-progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="save progress"
        >
          <div
            className={`modal-progress-fill${progress.status === 'error' ? ' failed' : ''}`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <ol className="modal-steps">
          {SAVE_STEPS.map((label, index) => {
            const complete = progress.status === 'done' || index < activeStep
            const current = progress.status === 'working' && index === activeStep
            const failed = progress.status === 'error' && index === progress.step
            const state = failed ? 'failed' : complete ? 'complete' : current ? 'current' : 'waiting'
            return (
              <li key={label} className={`modal-step ${state}`}>
                <span className="modal-step-mark" aria-hidden="true">
                  {state === 'complete' ? '✓' : state === 'failed' ? '!' : index + 1}
                </span>
                <span>{label}</span>
              </li>
            )
          })}
        </ol>

        {progress.status === 'done' && (
          <dl className="modal-details">
            <div>
              <dt>File</dt>
              <dd>{progress.result.name}</dd>
            </div>
            <div>
              <dt>Size</dt>
              <dd>{megabytes(progress.result.bytes)}</dd>
            </div>
            <div>
              <dt>Dimensions</dt>
              <dd>
                {STRIP.width} × {STRIP.height} px
              </dd>
            </div>
            <div>
              <dt>Format</dt>
              <dd>PNG image</dd>
            </div>
          </dl>
        )}

        {!working && (
          <div className="modal-actions">
            {progress.status === 'error' && (
              <button className="button" onClick={onRetry}>
                Try again
              </button>
            )}
            <button className={progress.status === 'error' ? 'button quiet' : 'button'} onClick={onClose}>
              {progress.status === 'error' ? 'Close' : 'Done'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
