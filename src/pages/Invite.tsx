import { CSSProperties, useState } from 'react'
import { TreeCanvas } from '../invite/TreeCanvas'
import { BOOTH_NAME, PARTY_YEAR } from '../lib/config'
import '../styles/invite.css'

// how long the camera flash plays before the booth comes up
const EXIT_MS = 820

const STRIPS = [
  { tone: 'ember', caption: 'merry & bright', tilt: -8 },
  { tone: 'pine', caption: 'christmas eve', tilt: 2 },
  { tone: 'frost', caption: 'ho ho ho', tilt: 10 },
] as const

const FAMILY_ASCII = [
  '                         ~~~                                                       ',
  '  ___   _   ___ _____ _  _  _   _   ___  ___ ___     ___  _   __  __ ___ _ __   __',
  ' / __| /_\\ / __|_   _/_\\| \\| | /_\\ | _ \\| __/ __|   | __|/_\\ |  \\/  |_ _| |\\ \\ / /',
  '| (__ / _ \\\\__ \\ | |/ _ \\ .` |/ _ \\|   /| _|\\__ \\   | _|/ _ \\| |\\/| || || |_\\ V / ',
  ' \\___/_/ \\_\\___/ |_/_/ \\_\\_|\\_/_/ \\_\\_|_\\___|___/   |_|/_/ \\_\\_|  |_|___|____|_|  ',
].join('\n')

export function Invite({ onEnter }: { onEnter: () => void }) {
  const [leaving, setLeaving] = useState(false)

  function enter() {
    if (leaving) return
    setLeaving(true)
    window.setTimeout(onEnter, EXIT_MS)
  }

  return (
    <div className={`landing${leaving ? ' leaving' : ''}`}>
      <div className="landing-glow" aria-hidden="true" />
      <TreeCanvas className="landing-tree" interactive />

      <header className="landing-top">
        <span className="landing-mark">
          <span className="landing-star" aria-hidden="true">✦</span> {BOOTH_NAME}
        </span>
        <span className="landing-year">{PARTY_YEAR}</span>
      </header>

      <div className="landing-family-wrap" aria-label="Castañares Family">
        <pre className="landing-family">{FAMILY_ASCII}</pre>
      </div>

      <main className="landing-main">
        <section className="landing-copy">
          <p className="landing-eyebrow">Season's greetings · {PARTY_YEAR}</p>
          <h1 className="landing-title">
            christmas
            <em>photobooth</em>
          </h1>
          <p className="landing-lead">
            Strike four poses, press ornaments and snowflakes into the print, and take home a
            keepsake strip. Nothing ever leaves your device.
          </p>
          <button type="button" className="landing-cta" onClick={enter} disabled={leaving}>
            Step inside
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M5 12h14M13 6l6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <ol className="landing-steps">
            <li><b>01</b>Snap four</li>
            <li><b>02</b>Decorate</li>
            <li><b>03</b>Save &amp; share</li>
          </ol>
        </section>

        <div className="landing-center-spacer" aria-hidden="true" />

        <section className="landing-strips" aria-hidden="true">
          {STRIPS.map((strip, index) => (
            <div
              key={strip.tone}
              className={`landing-strip tone-${strip.tone}`}
              style={{ '--tilt': `${strip.tilt}deg`, '--order': index } as CSSProperties}
            >
              {[0, 1, 2].map((shot) => (
                <div key={shot} className="landing-shot">
                  <span>{['✦', '❄', '★'][(shot + index) % 3]}</span>
                </div>
              ))}
              <p className="landing-caption">{strip.caption}</p>
            </div>
          ))}
        </section>
      </main>

      <div className="landing-flash" aria-hidden="true" />
    </div>
  )
}
