import { useEffect, useState } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { hebrewVoice, speakableText } from '../speech'

type ReadAloudButtonProps = {
  lines: string[]
  labels: { read: string; stop: string; noVoice: string }
}

export function ReadAloudButton({ lines, labels }: ReadAloudButtonProps) {
  const [speaking, setSpeaking] = useState(false)
  const [noVoice, setNoVoice] = useState(false)
  const supported = 'speechSynthesis' in window

  useEffect(() => {
    if (!supported) {
      return
    }

    // Some browsers load the voice list only after it is first requested.
    window.speechSynthesis.getVoices()
    return () => window.speechSynthesis.cancel()
  }, [supported])

  if (!supported) {
    return null
  }

  function toggle() {
    const synthesis = window.speechSynthesis
    synthesis.cancel()
    if (speaking) {
      setSpeaking(false)
      return
    }

    const voices = synthesis.getVoices()
    const voice = hebrewVoice(voices)
    if (voices.length > 0 && !voice) {
      setNoVoice(true)
      return
    }

    // One utterance per line: long utterances are cut off in some browsers.
    lines.forEach((line, index) => {
      const utterance = new SpeechSynthesisUtterance(speakableText(line))
      utterance.lang = 'he-IL'
      utterance.rate = 0.85
      if (voice) {
        utterance.voice = voice
      }
      if (index === lines.length - 1) {
        utterance.onend = () => setSpeaking(false)
      }
      synthesis.speak(utterance)
    })
    setSpeaking(true)
  }

  return (
    <div className="read-aloud">
      <button className="secondary-button" type="button" onClick={toggle}>
        {speaking ? <Square aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
        {speaking ? labels.stop : labels.read}
      </button>
      {noVoice && <p role="alert">{labels.noVoice}</p>}
    </div>
  )
}
