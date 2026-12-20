const MUSIC_KEY = 'lacxi:music'
const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99]
let audioContext: AudioContext | null = null
let melodyTimer: number | undefined
let melodyIndex = 0

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null

  const AudioContextConstructor = window.AudioContext
  if (!AudioContextConstructor) return null

  audioContext ??= new AudioContextConstructor()
  if (audioContext.state === 'suspended') void audioContext.resume()
  return audioContext
}

function playTone(frequency: number, duration: number, wave: OscillatorType = 'sine') {
  const context = getAudioContext()
  if (!context) return

  const oscillator = context.createOscillator()
  const volume = context.createGain()
  oscillator.type = wave
  oscillator.frequency.value = frequency
  volume.gain.setValueAtTime(0.0001, context.currentTime)
  volume.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.025)
  volume.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration)
  oscillator.connect(volume)
  volume.connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + duration + 0.04)
}

function playMelodyNote() {
  playTone(melody[melodyIndex % melody.length], 0.28, 'triangle')
  melodyIndex += 1
}

export function isMusicEnabled(): boolean {
  return typeof localStorage !== 'undefined' && localStorage.getItem(MUSIC_KEY) === 'true'
}

export function setMusicEnabled(enabled: boolean) {
  if (typeof localStorage !== 'undefined') localStorage.setItem(MUSIC_KEY, String(enabled))
  if (melodyTimer !== undefined) window.clearInterval(melodyTimer)
  melodyTimer = undefined

  if (enabled) {
    getAudioContext()
    playMelodyNote()
    melodyTimer = window.setInterval(playMelodyNote, 420)
  }
}

export function playFanSound() {
  playTone(784, 0.11, 'triangle')
  window.setTimeout(() => playTone(988, 0.12, 'triangle'), 70)
}

export function playPullSound() {
  playTone(440, 0.16, 'sine')
}

export function playRevealSound(isWinner: boolean) {
  if (isWinner) {
    playTone(659, 0.24, 'triangle')
    window.setTimeout(() => playTone(880, 0.35, 'triangle'), 120)
  } else {
    playTone(220, 0.25, 'sine')
  }
}
