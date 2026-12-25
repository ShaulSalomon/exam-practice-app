import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  BarChart3,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Home,
  Moon,
  RotateCcw,
  Settings,
  Shapes,
  Sun,
  Trash2,
} from 'lucide-react'
import { isolateMath } from './domain/bidi'
import { categoryLabels, questions } from './domain/questions'
import { filterByTypes, questionTypes, sanitizeDisabledTypes, typeOf } from './domain/questionTypes'
import { completeAttempt, getPercentage, getWeakestCategory } from './domain/scoring'
import { allDifficulties, difficultyNames, selectQuestions } from './domain/selection'
import { ReadAloudButton } from './components/ReadAloudButton'
import { SpatialVisual } from './components/SpatialVisual'
import { addNiqqud } from './niqqud/niqqud'
import { MAX_NIQQUD_LEVEL } from './niqqud/sources'
import type { Attempt, Category, CompletedAttempt, Difficulty, DifficultyRange, Question } from './domain/types'
import {
  clearProgress,
  getActiveAttempt,
  getCompletedAttempts,
  saveActiveAttempt,
  saveCompletedAttempt,
} from './storage/progressRepository'
import './App.css'

type Screen = 'home' | 'setup' | 'attempt' | 'result' | 'progress' | 'settings'
type Theme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'gaononi-theme'
const RANGE_STORAGE_KEY = 'gaononi-difficulty'
const TYPES_STORAGE_KEY = 'gaononi-disabled-types'
const NIQQUD_STORAGE_KEY = 'gaononi-niqqud'
const UNTIMED_STORAGE_KEY = 'gaononi-untimed'
const categories = Object.keys(categoryLabels) as Category[]
const difficulties = Object.keys(difficultyNames).map(Number) as Difficulty[]
const answerLetterNames = ['אלף', 'בית', 'גימל', 'דלת']

function getInitialRange(): DifficultyRange {
  try {
    const saved = JSON.parse(localStorage.getItem(RANGE_STORAGE_KEY) ?? 'null') as DifficultyRange | null
    if (saved && difficulties.includes(saved.min) && difficulties.includes(saved.max) && saved.min <= saved.max) {
      return saved
    }
  } catch {
    // An unreadable value falls back to all levels.
  }

  return allDifficulties
}

function getInitialDisabledTypes(): string[] {
  try {
    return sanitizeDisabledTypes(JSON.parse(localStorage.getItem(TYPES_STORAGE_KEY) ?? '[]'))
  } catch {
    return []
  }
}

function getInitialTheme(): Theme {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
  if (savedTheme === 'light' || savedTheme === 'dark') {
    return savedTheme
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function createAttempt(mode: 'practice' | 'exam', category: Category | 'mixed', pool: Question[], range: DifficultyRange, untimed: boolean): Attempt {
  const selected = selectQuestions(pool, category, mode === 'exam' ? 20 : 10, range)
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode,
    category,
    questionIds: selected.map((question) => question.id),
    answers: {},
    currentIndex: 0,
    startedAt: Date.now(),
    durationSeconds: mode === 'exam' && !untimed ? selected.length * 60 : null,
    completedAt: null,
  }
}

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [activeAttempt, setActiveAttempt] = useState<Attempt | null>(() => {
    const saved = getActiveAttempt()
    return saved && saved.questionIds.every((id) => questions.some((question) => question.id === id)) ? saved : null
  })
  const [completedAttempts, setCompletedAttempts] = useState<CompletedAttempt[]>(() => getCompletedAttempts())
  const [result, setResult] = useState<CompletedAttempt | null>(() => getCompletedAttempts()[0] ?? null)
  const [now, setNow] = useState(0)
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [range, setRange] = useState<DifficultyRange>(getInitialRange)
  const [disabledTypes, setDisabledTypes] = useState<string[]>(getInitialDisabledTypes)
  const [niqqud, setNiqqud] = useState(() => localStorage.getItem(NIQQUD_STORAGE_KEY) === 'true')
  const [untimed, setUntimed] = useState(() => localStorage.getItem(UNTIMED_STORAGE_KEY) === 'true')
  const questionMap = useMemo(() => new Map(questions.map((question) => [question.id, question])), [])
  const enabledQuestions = useMemo(() => filterByTypes(questions, new Set(disabledTypes)), [disabledTypes])
  const inRange = (question: Question) => question.difficulty >= range.min && question.difficulty <= range.max
  const available = (category: Category | 'mixed') =>
    enabledQuestions.filter((question) => inRange(question) && (category === 'mixed' || question.category === category)).length

  useEffect(() => {
    localStorage.setItem(RANGE_STORAGE_KEY, JSON.stringify(range))
  }, [range])

  useEffect(() => {
    localStorage.setItem(TYPES_STORAGE_KEY, JSON.stringify(disabledTypes))
  }, [disabledTypes])

  useEffect(() => {
    localStorage.setItem(NIQQUD_STORAGE_KEY, String(niqqud))
    document.documentElement.dataset.niqqud = String(niqqud)
  }, [niqqud])

  useEffect(() => {
    localStorage.setItem(UNTIMED_STORAGE_KEY, String(untimed))
  }, [untimed])

  // Interface text, with {0}, {1} for values. The literals of these calls are collected for vocalizing.
  const t = (text: string, ...values: Array<string | number>) =>
    (niqqud ? addNiqqud(text) : text).replace(/\{(\d)\}/g, (_, index) => String(values[Number(index)]))
  const questionText = (question: Question, text: string) =>
    niqqud && question.difficulty <= MAX_NIQQUD_LEVEL ? addNiqqud(text) : text

  const remainingSeconds = activeAttempt?.durationSeconds
    ? Math.max(0, activeAttempt.durationSeconds - Math.floor(((now || activeAttempt.startedAt) - activeAttempt.startedAt) / 1000))
    : null

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_STORAGE_KEY, theme)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101916' : '#176b52')
  }, [theme])

  const finishCurrentAttempt = useCallback(() => {
    if (!activeAttempt) {
      return
    }

    const completed = completeAttempt(activeAttempt, questions)
    saveCompletedAttempt(completed)
    setCompletedAttempts(getCompletedAttempts())
    setActiveAttempt(null)
    setResult(completed)
    setScreen('result')
  }, [activeAttempt])

  useEffect(() => {
    if (screen !== 'attempt' || !activeAttempt?.durationSeconds) {
      return
    }

    const durationSeconds = activeAttempt.durationSeconds
    const timer = window.setInterval(() => {
      const currentTime = Date.now()
      setNow(currentTime)
      if (currentTime >= activeAttempt.startedAt + durationSeconds * 1000) {
        finishCurrentAttempt()
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [activeAttempt, finishCurrentAttempt, screen])

  function startAttempt(mode: 'practice' | 'exam', category: Category | 'mixed') {
    const attempt = createAttempt(mode, category, enabledQuestions, range, untimed)
    if (attempt.questionIds.length === 0) {
      setScreen('settings')
      return
    }

    saveActiveAttempt(attempt)
    setActiveAttempt(attempt)
    setNow(attempt.startedAt)
    setScreen('attempt')
  }

  function updateActiveAttempt(changes: Partial<Attempt>) {
    if (!activeAttempt) {
      return
    }

    const updated = { ...activeAttempt, ...changes }
    setActiveAttempt(updated)
    saveActiveAttempt(updated)
  }

  function goHome() {
    setScreen('home')
  }

  function resetData() {
    if (!window.confirm(t('למחוק את כל ההתקדמות השמורה במכשיר?'))) {
      return
    }

    clearProgress()
    setActiveAttempt(null)
    setCompletedAttempts([])
    setResult(null)
    goHome()
  }

  function renderHeader() {
    return (
      <header className="topbar">
        <button className="brand brand-button" type="button" onClick={goHome} aria-label="חזרה לדף הבית של גאונוני">
          <span className="brand-mark"><Shapes aria-hidden="true" /></span>
          <span>{t('גאונוני')}</span>
        </button>
        <div className="header-actions">
          <span className="status-chip">{t('תרגול עצמאי')}</span>
          <button className="theme-toggle" type="button" onClick={() => setScreen('settings')} aria-label="הגדרות" title={t('הגדרות')}>
            <Settings aria-hidden="true" />
          </button>
          <button
            className="theme-toggle"
            type="button"
            onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
            aria-label={theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}
            title={theme === 'dark' ? t('מצב בהיר') : t('מצב כהה')}
          >
            {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>
        </div>
      </header>
    )
  }

  function renderRangePicker() {
    const pickers = [
      { label: t('מרמה'), key: 'min' },
      { label: t('עד רמה'), key: 'max' },
    ] as const

    return (
      <fieldset className="range-picker">
        <legend>{t('רמת קושי')}</legend>
        {pickers.map(({ label, key }) => (
          <label key={key}>
            <span>{label}</span>
            <select
              value={range[key]}
              onChange={(event) => {
                const level = Number(event.target.value) as Difficulty
                // Moving one end past the other drags the other one with it.
                setRange(key === 'min'
                  ? { min: level, max: level > range.max ? level : range.max }
                  : { min: level < range.min ? level : range.min, max: level })
              }}
            >
              {difficulties.map((level) => <option key={level} value={level}>{level} - {t(difficultyNames[level])}</option>)}
            </select>
          </label>
        ))}
      </fieldset>
    )
  }

  function renderSettings() {
    return (
      <>
        {renderHeader()}
        <section className="page-heading">
          <button className="back-button" type="button" onClick={goHome}><ChevronRight aria-hidden="true" /> {t('חזרה')}</button>
          <p className="eyebrow">{t('הגדרות')}</p>
          <h2>{t('איך לתרגל?')}</h2>
          <p>{t('הבחירה חלה על אימון ועל מבחן מלא. ליד כל סוג מוצג מספר השאלות ברמות שנבחרו.')}</p>
        </section>
        <fieldset className="type-picker">
          <legend>{t('קריאה וזמן')}</legend>
          <label>
            <input type="checkbox" checked={niqqud} onChange={() => setNiqqud((current) => !current)} />
            <span>{t('טקסט מנוקד')}</span>
            <small>{t('שאלות ברמות 4 ו־5 בלי ניקוד')}</small>
          </label>
          <label>
            <input type="checkbox" checked={untimed} onChange={() => setUntimed((current) => !current)} />
            <span>{t('מבחן מלא בלי טיימר')}</span>
          </label>
        </fieldset>
        {renderRangePicker()}
        {categories.map((category) => {
          const types = questionTypes.filter((type) => type.category === category)
          const enabledCount = types.filter((type) => !disabledTypes.includes(type.id)).length
          return (
            <fieldset className="type-picker" key={category}>
              <legend>{t(categoryLabels[category])}</legend>
              {types.map((type) => {
                const checked = !disabledTypes.includes(type.id)
                const count = questions.filter((question) => inRange(question) && typeOf(question)?.id === type.id).length
                return (
                  <label key={type.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      // Every category keeps at least one type.
                      disabled={checked && enabledCount === 1}
                      onChange={() => setDisabledTypes((current) => checked ? [...current, type.id] : current.filter((id) => id !== type.id))}
                    />
                    <span>{t(type.label)}</span>
                    <small>{count}</small>
                  </label>
                )
              })}
              {enabledCount < types.length && (
                <button type="button" className="secondary-button" onClick={() => setDisabledTypes((current) => current.filter((id) => !types.some((type) => type.id === id)))}>{t('סימון הכל')}</button>
              )}
              {available(category) === 0 && <p role="alert">{t('אין שאלות בסוגים וברמות שנבחרו.')}</p>}
            </fieldset>
          )
        })}
      </>
    )
  }

  function renderHome() {
    const examSize = Math.min(20, available('mixed'))

    return (
      <>
        {renderHeader()}
        <section className="welcome" aria-labelledby="welcome-title">
          <p className="eyebrow">{t('הכנה למבחני מחוננים')}</p>
          <h1 id="welcome-title">{t('מתרגלים. חושבים. מתקדמים.')}</h1>
          <p className="intro">{t('אימונים קצרים ומבחני סימולציה בעברית, בדיוק בקצב שמתאים לך.')}</p>
        </section>

        {activeAttempt && (
          <button className="resume-banner" type="button" onClick={() => setScreen('attempt')}>
            <RotateCcw aria-hidden="true" />
            <span><strong>{t('מבחן לא הושלם')}</strong>{t('המשיכו משאלה {0}', activeAttempt.currentIndex + 1)}</span>
            <ArrowLeft aria-hidden="true" />
          </button>
        )}

        {renderRangePicker()}
        <section className="dashboard" aria-label="אפשרויות תרגול">
          <button className="action-card primary-action" type="button" onClick={() => startAttempt('exam', 'mixed')}>
            <span className="action-icon"><Clock3 aria-hidden="true" /></span>
            <span className="action-copy"><strong>{t('מבחן מלא')}</strong><small>{untimed ? t('{0} שאלות מעורבות, בלי טיימר', examSize) : t('{0} שאלות מעורבות, {1} דקות', examSize, examSize)}</small></span>
            <span className="action-arrow" aria-hidden="true">←</span>
          </button>
          <button className="action-card" type="button" onClick={() => setScreen('setup')}>
            <span className="action-icon"><Brain aria-hidden="true" /></span>
            <span className="action-copy"><strong>{t('אימון קצר')}</strong><small>{t('עד 10 שאלות בנושא שתבחרו')}</small></span>
            <span className="action-arrow" aria-hidden="true">←</span>
          </button>
          <button className="action-card" type="button" onClick={() => setScreen('settings')}>
            <span className="action-icon"><Settings aria-hidden="true" /></span>
            <span className="action-copy"><strong>{t('הגדרות')}</strong><small>{disabledTypes.length ? t('{0} מתוך {1} סוגי שאלות', questionTypes.length - disabledTypes.length, questionTypes.length) : t('ניקוד, טיימר וסוגי שאלות')}</small></span>
            <span className="action-arrow" aria-hidden="true">←</span>
          </button>
          <button className="action-card" type="button" onClick={() => setScreen('progress')}>
            <span className="action-icon"><BarChart3 aria-hidden="true" /></span>
            <span className="action-copy"><strong>{t('ההתקדמות שלי')}</strong><small>{completedAttempts.length ? t('{0} מבחנים שמורים', completedAttempts.length) : t('תוצאות והמלצה לנושא הבא')}</small></span>
            <span className="action-arrow" aria-hidden="true">←</span>
          </button>
        </section>
      </>
    )
  }

  function renderSetup() {
    const categoryIcons = {
      verbal: Brain,
      math: BarChart3,
      spatial: Shapes,
    }

    return (
      <>
        {renderHeader()}
        <section className="page-heading">
          <button className="back-button" type="button" onClick={goHome}><ChevronRight aria-hidden="true" /> {t('חזרה')}</button>
          <p className="eyebrow">{t('אימון קצר')}</p>
          <h2>{t('באיזה תחום נתרגל?')}</h2>
          <p>{t('עד 10 שאלות מקוריות, ללא טיימר, עם הסבר מלא בסיום.')}</p>
        </section>
        {renderRangePicker()}
        <div className="category-list">
          {categories.map((category) => {
            const Icon = categoryIcons[category]
            const size = Math.min(10, available(category))
            return (
              <button className="category-button" type="button" key={category} onClick={() => startAttempt('practice', category)}>
                <span className="action-icon"><Icon aria-hidden="true" /></span>
                <span><strong>{t(categoryLabels[category])}</strong><small>{size === 0 ? t('אין שאלות, שנו בהגדרות') : range.min === range.max ? t('{0} שאלות ברמה {1}', size, range.min) : t('{0} שאלות ברמות {1} עד {2}', size, range.min, range.max)}</small></span>
                <ChevronLeft aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </>
    )
  }

  function renderAttempt() {
    if (!activeAttempt) {
      setScreen('home')
      return null
    }

    const question = questionMap.get(activeAttempt.questionIds[activeAttempt.currentIndex])
    if (!question) {
      return null
    }

    const selectedAnswer = activeAttempt.answers[question.id]
    const isLast = activeAttempt.currentIndex === activeAttempt.questionIds.length - 1
    const answeredCount = Object.keys(activeAttempt.answers).length
    const spokenLines = [
      ...question.prompt.split('\n'),
      // Drawn options have nothing to read.
      ...(question.optionVisuals ? [] : question.options.map((option, index) => `תשובה ${answerLetterNames[index]}: ${option}`)),
    ]

    return (
      <>
        <header className="attempt-header">
          <button className="icon-button" type="button" onClick={goHome} aria-label="חזרה למסך הבית"><Home aria-hidden="true" /></button>
          <span>{activeAttempt.mode === 'exam' ? t('מבחן מלא') : t(categoryLabels[activeAttempt.category as Category])}</span>
          {remainingSeconds !== null ? <span className={`timer ${remainingSeconds < 120 ? 'timer-warning' : ''}`}><Clock3 aria-hidden="true" /> {formatTime(remainingSeconds)}</span> : <span className="practice-tag">{t('ללא זמן')}</span>}
        </header>
        <div className="progress-track" aria-label={`${activeAttempt.currentIndex + 1} מתוך ${activeAttempt.questionIds.length} שאלות`}>
          <span style={{ width: `${((activeAttempt.currentIndex + 1) / activeAttempt.questionIds.length) * 100}%` }} />
        </div>
        <section className="question-panel">
          <div className="question-meta"><span>{t('שאלה {0} מתוך {1}', activeAttempt.currentIndex + 1, activeAttempt.questionIds.length)}</span><span>{t('{0} · רמה {1}', t(categoryLabels[question.category]), question.difficulty)}</span></div>
          <h2>{isolateMath(questionText(question, question.prompt))}</h2>
          <ReadAloudButton
            key={question.id}
            lines={spokenLines}
            labels={{ read: t('הקראה'), stop: t('עצירה'), noVoice: t('לא נמצא קול בעברית במכשיר.') }}
          />
          {question.visual && <SpatialVisual spec={question.visual} />}
          <div className={`answers ${question.optionVisuals ? 'visual-answers' : ''}`} role="radiogroup" aria-label="תשובות אפשריות">
            {question.options.map((option, answerIndex) => (
              <button className={`answer-button ${selectedAnswer === answerIndex ? 'selected' : ''}`} type="button" role="radio" aria-checked={selectedAnswer === answerIndex} aria-label={`תשובה ${question.optionVisuals ? answerIndex + 1 : 'אבגד'[answerIndex]}: ${option}`} key={`${question.id}-${answerIndex}`} onClick={() => updateActiveAttempt({ answers: { ...activeAttempt.answers, [question.id]: answerIndex } })}>
                <span className="answer-letter">{question.optionVisuals ? answerIndex + 1 : 'אבגד'[answerIndex]}</span>
                {question.optionVisuals ? <SpatialVisual spec={question.optionVisuals[answerIndex]} compact /> : <span>{isolateMath(questionText(question, option))}</span>}
                {selectedAnswer === answerIndex && <Check className="answer-check" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </section>
        <div className="attempt-footer">
          <button className="secondary-button" type="button" disabled={activeAttempt.currentIndex === 0} onClick={() => updateActiveAttempt({ currentIndex: activeAttempt.currentIndex - 1 })}><ChevronRight aria-hidden="true" /> {t('קודמת')}</button>
          <span>{t('{0} נענו', answeredCount)}</span>
          {isLast ? (
            <button className="primary-button" type="button" onClick={finishCurrentAttempt}>{t('סיום')} <Check aria-hidden="true" /></button>
          ) : (
            <button className="primary-button" type="button" onClick={() => updateActiveAttempt({ currentIndex: activeAttempt.currentIndex + 1 })}>{t('הבא')} <ChevronLeft aria-hidden="true" /></button>
          )}
        </div>
      </>
    )
  }

  function renderResult() {
    if (!result) {
      return renderHome()
    }

    const percentage = getPercentage(result.correctCount, result.totalCount)
    return (
      <>
        {renderHeader()}
        <section className="result-hero">
          <span className="score-ring">{percentage}<small>%</small></span>
          <div><p className="eyebrow">{t('המבחן הסתיים')}</p><h2>{percentage >= 80 ? t('עבודה מצוינת') : percentage >= 60 ? t('בסיס טוב, ממשיכים להתקדם') : t('כל ניסיון מקרב למטרה')}</h2><p>{t('{0} תשובות נכונות מתוך {1}', result.correctCount, result.totalCount)}</p></div>
        </section>
        <div className="result-actions"><button className="primary-button" type="button" onClick={goHome}>{t('למסך הבית')}</button><button className="secondary-button" type="button" onClick={() => { setResult(result); setScreen('progress') }}>{t('להתקדמות')}</button></div>
        <section className="review-section">
          <h3>{t('סקירת התשובות')}</h3>
          {result.questionIds.map((questionId, questionIndex) => {
            const question = questionMap.get(questionId)
            const answer = result.answers[questionId]
            if (!question) {
              return (
                <article className="review-item removed" key={questionId}>
                  <div className="review-title"><strong>{questionIndex + 1}. {t('השאלה הוסרה מהמאגר')}</strong></div>
                </article>
              )
            }
            const isCorrect = answer === question.correctIndex
            return (
              <article className={`review-item ${isCorrect ? 'correct' : 'incorrect'}`} key={questionId}>
                <div className="review-title"><strong>{questionIndex + 1}. {isolateMath(questionText(question, question.prompt))}</strong><span>{isCorrect ? t('נכון') : answer === undefined ? t('לא נענתה') : t('לתיקון')}</span></div>
                {question.visual && <SpatialVisual spec={question.visual} compact />}
                <div className="review-answer"><b>{t('התשובה:')}</b> {question.optionVisuals ? <SpatialVisual spec={question.optionVisuals[question.correctIndex]} compact /> : <span>{isolateMath(questionText(question, question.options[question.correctIndex]))}</span>}</div>
                <p>{isolateMath(questionText(question, question.explanation))}</p>
              </article>
            )
          })}
        </section>
      </>
    )
  }

  function renderProgress() {
    const recommendation = getWeakestCategory(completedAttempts, questions)
    return (
      <>
        {renderHeader()}
        <section className="page-heading">
          <button className="back-button" type="button" onClick={goHome}><ChevronRight aria-hidden="true" /> {t('חזרה')}</button>
          <p className="eyebrow">{t('היסטוריה מקומית')}</p><h2>{t('ההתקדמות שלי')}</h2>
          <p>{t('המבחנים והתוצאות נשמרים במכשיר הזה בלבד.')}</p>
        </section>
        {recommendation && (
          <div className="recommendation-card">
            <Brain aria-hidden="true" />
            <div><strong>{t('כדאי לתרגל עכשיו: {0}', t(categoryLabels[recommendation.category]))}</strong><p>{t('דיוק של {0}% בתשובות שנענו עד כה.', recommendation.percentage)}</p></div>
            <button className="primary-button" type="button" onClick={() => startAttempt('practice', recommendation.category)}>{t('לאימון')}</button>
          </div>
        )}
        {completedAttempts.length === 0 ? (
          <div className="empty-state"><BarChart3 aria-hidden="true" /><h3>{t('עוד לא התחלתם לתרגל')}</h3><p>{t('התוצאה הראשונה וההמלצה הבאה יופיעו כאן.')}</p><button className="primary-button" type="button" onClick={() => setScreen('setup')}>{t('לתחילת אימון')}</button></div>
        ) : (
          <div className="history-list">
            {completedAttempts.map((attempt) => (
              <button className="history-item" type="button" key={attempt.id} onClick={() => { setResult(attempt); setScreen('result') }}>
                <span className="history-score">{getPercentage(attempt.correctCount, attempt.totalCount)}%</span>
                <span><strong>{attempt.mode === 'exam' ? t('מבחן מלא') : t('אימון {0}', t(categoryLabels[attempt.category as Category]))}</strong><small>{new Date(attempt.completedAt).toLocaleDateString('he-IL')} · {attempt.correctCount}/{attempt.totalCount}</small></span>
                <ChevronLeft aria-hidden="true" />
              </button>
            ))}
            <button className="delete-button" type="button" onClick={resetData}><Trash2 aria-hidden="true" /> {t('מחיקת כל ההתקדמות')}</button>
          </div>
        )}
      </>
    )
  }

  return (
    <main className="app-shell">
      {screen === 'home' && renderHome()}
      {screen === 'setup' && renderSetup()}
      {screen === 'attempt' && renderAttempt()}
      {screen === 'result' && renderResult()}
      {screen === 'progress' && renderProgress()}
      {screen === 'settings' && renderSettings()}
      <footer><span>{t('שאלות מקוריות לתרגול בלבד')}</span><span aria-hidden="true">•</span><span>{t('הנתונים נשמרים במכשיר')}</span></footer>
    </main>
  )
}

export default App
