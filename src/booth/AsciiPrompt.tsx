import { useEffect, useState } from 'react'

type PromptKey = 'READY' | 'SMILE' | 'POSE' | 'SNAP'

const ART: Record<PromptKey, string> = {
  READY: [
    ' ____  _____    _    ______   __',
    '|  _ \\| ____|  / \\  |  _ \\ \\ / /',
    '| |_) |  _|   / _ \\ | | | \\ V / ',
    '|  _ <| |___ / ___ \\| |_| || |  ',
    '|_| \\_\\_____/_/   \\_\\____/ |_|  ',
  ].join('\n'),
  SMILE: [
    ' ____  __  __ ___ _     _____ ',
    '/ ___||  \\/  |_ _| |   | ____|',
    '\\___ \\| |\\/| || || |   |  _|  ',
    ' ___) | |  | || || |___| |___ ',
    '|____/|_|  |_|___|_____|_____|',
  ].join('\n'),
  POSE: [
    ' ____   ___  ____  _____ ',
    '|  _ \\ / _ \\/ ___|| ____|',
    '| |_) | | | \\___ \\|  _|  ',
    '|  __/| |_| |___) | |___ ',
    '|_|    \\___/|____/|_____|',
  ].join('\n'),
  SNAP: [
    ' ____  _   _    _    ____  _',
    '/ ___|| \\ | |  / \\  |  _ \\| |',
    '\\___ \\|  \\| | / _ \\ | |_) | |',
    ' ___) | |\\  |/ ___ \\|  __/|_|',
    '|____/|_| \\_/_/   \\_\\_|   (_)',
  ].join('\n'),
}

const IDLE_CYCLE: PromptKey[] = ['READY', 'SMILE', 'POSE']

export function AsciiPrompt({
  shooting,
  countdown,
  flashing,
}: {
  shooting: boolean
  countdown: number | null
  flashing: boolean
}) {
  const [idleIndex, setIdleIndex] = useState(0)

  useEffect(() => {
    if (shooting) return
    const timer = window.setInterval(() => {
      setIdleIndex((current) => (current + 1) % IDLE_CYCLE.length)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [shooting])

  let key: PromptKey
  if (flashing || countdown === 0) {
    key = 'SNAP'
  } else if (countdown === 1) {
    key = 'SMILE'
  } else if (countdown !== null) {
    key = 'POSE'
  } else if (shooting) {
    key = 'SMILE'
  } else {
    key = IDLE_CYCLE[idleIndex]
  }

  return (
    <div className={`ascii-prompt${key === 'SNAP' ? ' snap' : ''}`} aria-hidden="true">
      <pre>{ART[key]}</pre>
      <span className="ascii-prompt-sub">
        {key === 'SNAP' ? '✦ flash ✦' : key === 'SMILE' ? '✦ say cheese ✦' : '✦ christmas photobooth ✦'}
      </span>
    </div>
  )
}
