import { AnimatePresence, motion } from 'framer-motion'
import gsap from 'gsap'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, Heart, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { recipient, wishes } from './data/garden'
import musicTrackUrl from '../paulyudin-soft-hopeful-piano-164828.mp3'
import './App.css'

const GardenScene = lazy(() => import('./scene/GardenScene').then((module) => ({ default: module.GardenScene })))

const sceneCopy = [
  {
    eyebrow: 'UNTUK HARI ISTIMEWAMU',
    title: 'Perjuanganmu layak dirayakan.',
    body: 'Taman kecil ini tumbuh untuk menyambut hari pentingmu, Ara.',
  },
  {
    eyebrow: 'SEBUAH PESAN MENANTI',
    title: 'Ikuti kepakan kecil ini.',
    body: 'Ada pesan khusus yang menunggumu di ujung perjalanan.',
  },
  {
    eyebrow: 'SEBUAH BUKET PENUH SEMANGAT',
    title: 'Setiap bunga menyimpan semangat untukmu.',
    body: 'Tarik napas, percaya pada dirimu, dan jawab satu pertanyaan demi satu.',
  },
]

function App() {
  const [phase, setPhase] = useState(0)
  const [messageIndex, setMessageIndex] = useState(0)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [replayKey, setReplayKey] = useState(0)
  const journeyProgress = useRef({ value: 0 })
  const timeline = useRef(null)
  const phaseTimer = useRef(null)
  const audio = useRef(null)

  useEffect(() => () => {
    timeline.current?.kill()
    window.clearTimeout(phaseTimer.current)
    if (audio.current) audio.current.pause()
  }, [])

  const beginJourney = () => {
    timeline.current?.kill()
    window.clearTimeout(phaseTimer.current)
    journeyProgress.current.value = 0
    setMessageIndex(0)
    setPhase(1)
    const story = gsap.timeline()
    story.to(journeyProgress.current, { value: 1, duration: 14, ease: 'sine.inOut' })
      .call(() => {
        setPhase(2)
        phaseTimer.current = window.setTimeout(() => setPhase(3), 7200)
      })
    timeline.current = story
  }

  const replayJourney = () => {
    timeline.current?.kill()
    window.clearTimeout(phaseTimer.current)
    journeyProgress.current.value = 0
    setMessageIndex(0)
    setPhase(0)
    setReplayKey((value) => value + 1)
  }

  const skipToMessage = () => {
    timeline.current?.kill()
    window.clearTimeout(phaseTimer.current)
    journeyProgress.current.value = 1
    setPhase(3)
  }

  const advanceWish = () => setMessageIndex((value) => (value + 1) % wishes.length)

  const toggleMusic = async () => {
    setAudioError('')
    if (!audio.current) return
    try {
      if (musicPlaying) {
        audio.current.pause()
        setMusicPlaying(false)
      } else {
        await audio.current.play()
        setMusicPlaying(true)
      }
    } catch (error) {
      setAudioError('Musik belum dapat diputar. Coba tekan tombol musik sekali lagi.')
      console.error('Unable to play the garden music.', error)
    }
  }

  const currentCopy = sceneCopy[Math.min(Math.max(phase, 0), 2)]
  const currentWish = wishes[messageIndex]

  return (
    <main className="enchanted-app">
      <Suspense fallback={<div className="scene-loading" aria-hidden="true" />}>
        <GardenScene phase={phase} progressRef={journeyProgress} replayKey={replayKey} />
      </Suspense>
      <div className="scene-vignette" />
      <div className="sun-haze" />

      <header className="topbar flex items-center">
        <a className="brand flex items-center" href="#home" aria-label="Enchanted Bloom home">
          <span className="brand-mark"><Heart size={15} fill="currentColor" /></span>
          <span>Enchanted Bloom</span>
        </a>
        <div className="topbar-actions">
          <span className="chapter-label">A LITTLE GARDEN OF WISHES</span>
          <button className="audio-button" type="button" onClick={toggleMusic} aria-label={musicPlaying ? 'Matikan musik' : 'Putar musik'}>
            {musicPlaying ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      <AnimatePresence mode="wait">
        {phase < 3 ? (
          <motion.section
            key={`story-${phase}`}
            className={`story-panel story-phase-${phase}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            aria-live="polite"
          >
            <p className="eyebrow">{currentCopy.eyebrow}</p>
            <h1>{currentCopy.title}</h1>
            <p className="story-description">{currentCopy.body}</p>
            {phase === 0 ? (
              <button className="primary-button" type="button" onClick={beginJourney}>
                <span>Enter the garden</span>
                <ArrowRight size={17} />
              </button>
            ) : phase === 2 ? (
              <button className="text-button" type="button" onClick={skipToMessage}>
                Continue to your note <ArrowDown size={15} />
              </button>
            ) : (
              <div className="journey-indicator">
                <span className="journey-orbit"><span /></span>
                <span>The garden is leading the way</span>
              </div>
            )}
          </motion.section>
        ) : (
          <motion.section
            key="personal-note"
            className="personal-scene"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4 }}
            aria-live="polite"
          >
            <FallingPetals />
            <div className="personal-card">
              <div className="portrait">
                <img src={recipient.photo} alt={`${recipient.name} smiling`} loading="lazy" />
              </div>
              <div className="personal-copy">
                <p className="eyebrow">A NOTE FOR {recipient.name.toUpperCase()}</p>
                <h1>{currentWish.message}</h1>
                <p className="personal-note">{recipient.note}</p>
                <button className="next-button" type="button" onClick={advanceWish}>
                  <span>Another little wish</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <footer className="bottombar">
        <div className="story-progress" aria-label={`Scene ${Math.min(phase + 1, 4)} of 4`}>
          {[0, 1, 2, 3].map((step) => (
            <span key={step} className={step <= phase ? 'active' : ''} />
          ))}
          <span className="progress-caption">{['THE GARDEN', 'THE JOURNEY', 'THE BOUQUET', 'YOUR WISH'][Math.min(phase, 3)]}</span>
        </div>
        <button className="replay-button" type="button" onClick={replayJourney}>
          <RotateCcw size={14} />
          <span>Replay the story</span>
        </button>
      </footer>

      <audio ref={audio} src={musicTrackUrl} loop preload="none" aria-label="Soft instrumental garden music" />
      {audioError && <p className="audio-error" role="status">{audioError}</p>}
    </main>
  )
}

function FallingPetals() {
  return (
    <div className="falling-petals" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => (
        <span
          key={index}
          style={{
            left: `${7 + ((index * 37) % 88)}%`,
            animationDelay: `${(index % 6) * -1.3}s`,
            animationDuration: `${11 + (index % 4) * 1.8}s`,
          }}
        />
      ))}
    </div>
  )
}

export default App
