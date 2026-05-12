export type ExamQuestion = {
  id: string
  question_text: string
  question_type: string
  options: unknown
  correct_answer?: unknown
  points: number | string | null
  sort_order: number | null
}

export type DeliveredQuestion = {
  id: string
  question_text: string
  question_type: string
  options: string[]
  points: number
}

export function prepareQuestionsForAttempt(questions: ExamQuestion[], seed: string): DeliveredQuestion[] {
  const delivered = questions
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((question, index) => ({
      id: question.id,
      question_text: question.question_text,
      question_type: question.question_type,
      options: seededShuffle(parseOptions(question.options), `${seed}:choices:${question.id}`),
      points: normalizePoints(question.points),
      originalIndex: index,
    }))

  return seededShuffle(delivered, `${seed}:questions`).map(({ originalIndex: _originalIndex, ...question }) => question)
}

export function gradeAnswer(question: ExamQuestion, rawAnswer: FormDataEntryValue | null): {
  answer: string | null
  isCorrect: boolean
  pointsAwarded: number
} {
  const answer = typeof rawAnswer === "string" && rawAnswer.trim() ? rawAnswer.trim() : null
  const correctAnswers = parseCorrectAnswers(question.correct_answer)
  const points = normalizePoints(question.points)
  const isCorrect = Boolean(answer && correctAnswers.some((correct) => sameAnswer(correct, answer)))

  return {
    answer,
    isCorrect,
    pointsAwarded: isCorrect ? points : 0,
  }
}

export function parseOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map((option) => String(option)).filter(Boolean)
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed.map((option) => String(option)).filter(Boolean)
    } catch {
      return []
    }
  }
  return []
}

export function parseCorrectAnswers(raw: unknown): string[] {
  if (raw == null) return []
  if (Array.isArray(raw)) return raw.map((answer) => String(answer))
  if (typeof raw === "string") {
    const trimmed = raw.trim()
    if (!trimmed) return []

    try {
      const parsed = JSON.parse(trimmed)
      if (Array.isArray(parsed)) return parsed.map((answer) => String(answer))
      if (parsed != null && typeof parsed !== "object") return [String(parsed)]
    } catch {
      return [trimmed]
    }

    return [trimmed]
  }
  if (typeof raw === "boolean") return [raw ? "true" : "false"]
  if (typeof raw === "number") return [String(raw)]
  return [JSON.stringify(raw)]
}

export function normalizePoints(value: number | string | null | undefined): number {
  const points = Number(value)
  return Number.isFinite(points) && points > 0 ? points : 1
}

export function remainingSeconds(startedAt: string, durationMinutes: number): number {
  const started = new Date(startedAt).getTime()
  const ends = started + durationMinutes * 60 * 1000
  return Math.max(0, Math.ceil((ends - Date.now()) / 1000))
}

function sameAnswer(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase()
}

function seededShuffle<T>(items: T[], seed: string): T[] {
  const result = items.slice()
  const random = mulberry32(hashSeed(seed))

  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
  }

  return result
}

function hashSeed(seed: string): number {
  let hash = 2166136261
  for (let index = 0; index < seed.length; index++) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed: number): () => number {
  return () => {
    let value = (seed += 0x6d2b79f5)
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}
