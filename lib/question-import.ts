import { inflateRawSync } from "node:zlib"

export type ImportedQuestion = {
  question_text: string
  options: string[]
  correct_answer: string
}

type ZipEntry = {
  name: string
  method: number
  compressedSize: number
  localHeaderOffset: number
}

const choiceLabelPattern = /(?:^|\s)(\*\*)?([A-Da-d])[\.\)]\s+/g

/** Paste or typed bulk input: plain-text (numbered MCQ) or a JSON array / `{ "questions": [...] }`. */
export function parseQuestionImportString(content: string): ImportedQuestion[] {
  const trimmed = content.trim()
  if (!trimmed) return []

  const first = trimmed[0]
  if (first === "{" || first === "[") {
    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      throw new Error("Invalid JSON.")
    }
    return normalizeJsonQuestions(parsed)
  }

  return parseQuestionText(trimmed)
}

export async function parseQuestionImportFile(file: File): Promise<ImportedQuestion[]> {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? ""

  if (extension === "json") {
    return normalizeJsonQuestions(JSON.parse(await file.text()))
  }

  if (extension === "docx") {
    const buffer = Buffer.from(await file.arrayBuffer())
    return parseQuestionText(extractTextFromDocx(buffer))
  }

  if (extension === "txt" || extension === "text") {
    return parseQuestionText(await file.text())
  }

  throw new Error("Unsupported file type. Upload JSON, TXT, or DOCX.")
}

export function parseQuestionText(input: string): ImportedQuestion[] {
  const normalized = normalizeText(input)
  const { body, answerKey } = splitAnswerKey(normalized)
  const blocks = splitIntoQuestionBlocks(body)
  const questions: ImportedQuestion[] = []

  for (const block of blocks) {
    const parsed = parseQuestionBlock(block, answerKey)
    if (parsed) questions.push(parsed)
  }

  return questions
}

function normalizeJsonQuestions(value: unknown): ImportedQuestion[] {
  const source = Array.isArray(value)
    ? value
    : value && typeof value === "object" && Array.isArray((value as { questions?: unknown }).questions)
      ? (value as { questions: unknown[] }).questions
      : []

  const questions: ImportedQuestion[] = []

  for (const item of source) {
    if (!item || typeof item !== "object") continue
    const record = item as Record<string, unknown>
    const questionText = String(record.question_text ?? record.question ?? "").trim()
    const options = normalizeOptions(record.options ?? record.choices)

    if (!questionText || options.length < 2) continue

    const correctValue = String(record.correct_answer ?? record.correct ?? "").trim()
    const correctAnswer = resolveCorrectAnswer(correctValue, options) ?? options[0]

    questions.push({
      question_text: questionText,
      options,
      correct_answer: correctAnswer,
    })
  }

  return questions
}

function normalizeOptions(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return value
    .map((option) => {
      if (option && typeof option === "object") {
        return String((option as Record<string, unknown>).text ?? (option as Record<string, unknown>).choice_text ?? "").trim()
      }
      return String(option).trim()
    })
    .map(stripAnswerMarkers)
    .filter(Boolean)
}

function resolveCorrectAnswer(value: string, options: string[]): string | null {
  if (!value) return null
  const letter = value.trim().replace(/[^A-Za-z]/g, "").toUpperCase()

  if (letter.length === 1) {
    const index = letter.charCodeAt(0) - 65
    if (index >= 0 && index < options.length) return options[index]
  }

  const normalizedValue = normalizeComparable(stripAnswerMarkers(value))
  return options.find((option) => normalizeComparable(option) === normalizedValue) ?? null
}

function splitAnswerKey(text: string): { body: string; answerKey: Map<number, string> } {
  const answerKey = new Map<number, string>()
  const match = text.match(/\n\s*(answer\s*key|answers?)\s*:?\s*\n/i)

  if (!match || match.index == null) {
    return { body: text, answerKey }
  }

  const body = text.slice(0, match.index)
  const keyText = text.slice(match.index)
  const keyPattern = /(?:^|\s)(\d{1,4})\s*[\.\)\-:]?\s*([A-Da-d])(?:\s|$)/g
  let keyMatch: RegExpExecArray | null

  while ((keyMatch = keyPattern.exec(keyText)) !== null) {
    answerKey.set(Number(keyMatch[1]), keyMatch[2].toUpperCase())
  }

  return { body, answerKey }
}

function splitIntoQuestionBlocks(text: string): string[] {
  return text
    .replace(/\r/g, "\n")
    .split(/(?=^\s*\d{1,4}[\.\)]\s+)/m)
    .map((block) => block.trim())
    .filter((block) => /^\d{1,4}[\.\)]\s+/.test(block))
}

function parseQuestionBlock(block: string, answerKey: Map<number, string>): ImportedQuestion | null {
  const numberMatch = block.match(/^(\d{1,4})[\.\)]\s+([\s\S]*)$/)
  if (!numberMatch) return null

  const questionNumber = Number(numberMatch[1])
  const content = normalizeInlineChoices(numberMatch[2])
  const matches = [...content.matchAll(choiceLabelPattern)]

  if (matches.length < 2) return null

  const questionText = cleanQuestionText(content.slice(0, matches[0].index ?? 0))
  if (!questionText) return null

  const options: string[] = []
  let markedLetter: string | null = null

  for (let index = 0; index < matches.length; index++) {
    const match = matches[index]
    const start = (match.index ?? 0) + match[0].length
    const end = index + 1 < matches.length ? matches[index + 1].index ?? content.length : content.length
    const letter = match[2].toUpperCase()
    const rawOption = content.slice(start, end).trim()
    const markerNearLabel = Boolean(match[1])
    const markerInText = /\*\*[\s\S]+?\*\*/.test(rawOption)
    const cleanOption = stripAnswerMarkers(rawOption)

    if (cleanOption) {
      if ((markerNearLabel || markerInText) && !markedLetter) markedLetter = letter
      options.push(cleanOption)
    }
  }

  if (options.length < 2) return null

  const answerLetter = markedLetter ?? answerKey.get(questionNumber) ?? "A"
  const answerIndex = answerLetter.charCodeAt(0) - 65
  const correctAnswer = answerIndex >= 0 && answerIndex < options.length ? options[answerIndex] : options[0]

  return {
    question_text: questionText,
    options,
    correct_answer: correctAnswer,
  }
}

function extractTextFromDocx(buffer: Buffer): string {
  const entries = readZipEntries(buffer)
  const documentEntry = entries.find((entry) => entry.name === "word/document.xml")
  if (!documentEntry) throw new Error("Invalid DOCX: word/document.xml was not found.")

  const xml = extractZipEntry(buffer, documentEntry).toString("utf8")
  return documentXmlToText(xml)
}

function readZipEntries(buffer: Buffer): ZipEntry[] {
  const eocdOffset = findEndOfCentralDirectory(buffer)
  const centralDirectoryOffset = buffer.readUInt32LE(eocdOffset + 16)
  const entries: ZipEntry[] = []
  let offset = centralDirectoryOffset

  while (offset < buffer.length && buffer.readUInt32LE(offset) === 0x02014b50) {
    const method = buffer.readUInt16LE(offset + 10)
    const compressedSize = buffer.readUInt32LE(offset + 20)
    const fileNameLength = buffer.readUInt16LE(offset + 28)
    const extraLength = buffer.readUInt16LE(offset + 30)
    const commentLength = buffer.readUInt16LE(offset + 32)
    const localHeaderOffset = buffer.readUInt32LE(offset + 42)
    const name = buffer.slice(offset + 46, offset + 46 + fileNameLength).toString("utf8")

    entries.push({ name, method, compressedSize, localHeaderOffset })
    offset += 46 + fileNameLength + extraLength + commentLength
  }

  return entries
}

function extractZipEntry(buffer: Buffer, entry: ZipEntry): Buffer {
  const offset = entry.localHeaderOffset
  if (buffer.readUInt32LE(offset) !== 0x04034b50) {
    throw new Error(`Invalid ZIP local header for ${entry.name}.`)
  }

  const fileNameLength = buffer.readUInt16LE(offset + 26)
  const extraLength = buffer.readUInt16LE(offset + 28)
  const dataStart = offset + 30 + fileNameLength + extraLength
  const compressed = buffer.slice(dataStart, dataStart + entry.compressedSize)

  if (entry.method === 0) return compressed
  if (entry.method === 8) return inflateRawSync(compressed)

  throw new Error(`Unsupported DOCX compression method ${entry.method}.`)
}

function findEndOfCentralDirectory(buffer: Buffer): number {
  const minimumOffset = Math.max(0, buffer.length - 0xffff - 22)

  for (let offset = buffer.length - 22; offset >= minimumOffset; offset--) {
    if (buffer.readUInt32LE(offset) === 0x06054b50) return offset
  }

  throw new Error("Invalid DOCX/ZIP file.")
}

function documentXmlToText(xml: string): string {
  return xml
    .replace(/<w:tab\/>/g, " ")
    .replace(/<w:br\/>/g, "\n")
    .replace(/<w:p\b[\s\S]*?<\/w:p>/g, (paragraph) => `${extractParagraphText(paragraph)}\n`)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
}

function extractParagraphText(paragraph: string): string {
  const runs = paragraph.match(/<w:r\b[\s\S]*?<\/w:r>/g) ?? []
  const parts = runs.map((run) => {
    const isBold = /<w:b\b/.test(run)
    const text = [...run.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
      .map((match) => match[1])
      .join("")

    if (!text) return ""
    const decoded = text
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")

    return isBold ? `**${decoded}**` : decoded
  })

  return parts.join("")
}

function normalizeText(text: string): string {
  return text
    .replace(/\uFEFF/g, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\r/g, "\n")
    .replace(/\t/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function normalizeInlineChoices(text: string): string {
  return text.replace(/\s{2,}(?=(\*\*)?[A-Da-d][\.\)]\s+)/g, "\n")
}

function cleanQuestionText(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

function stripAnswerMarkers(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

function normalizeComparable(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim()
}
