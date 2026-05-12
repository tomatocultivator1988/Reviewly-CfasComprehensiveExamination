"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Clock, Send } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { DeliveredQuestion } from "@/lib/exam-delivery"

type ExamRunnerProps = {
  attemptId: string
  title: string
  durationMinutes: number
  remainingSeconds: number
  questions: DeliveredQuestion[]
  selectedAnswers: Record<string, string>
  submitAction: (formData: FormData) => Promise<void>
}

export function ExamRunner({
  attemptId,
  title,
  durationMinutes,
  remainingSeconds,
  questions,
  selectedAnswers,
  submitAction,
}: ExamRunnerProps) {
  const [secondsLeft, setSecondsLeft] = useState(remainingSeconds)
  const formRef = useRef<HTMLFormElement>(null)
  const hasAutoSubmitted = useRef(false)

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (!hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true
        formRef.current?.requestSubmit()
      }
      return
    }

    const timer = window.setInterval(() => {
      setSecondsLeft((value) => Math.max(0, value - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [secondsLeft])

  const answeredCount = useMemo(() => Object.keys(selectedAnswers).length, [selectedAnswers])
  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  return (
    <form ref={formRef} action={submitAction} className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <input type="hidden" name="attempt_id" value={attemptId} />
      <div className="sticky top-0 z-20 -mx-4 border-b border-border/70 bg-background/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-primary">Exam in progress</p>
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              {questions.length} questions | {durationMinutes} minutes | {answeredCount} answered
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={
                "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold " +
                (secondsLeft <= 60
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : "border-border bg-card text-foreground")
              }
            >
              <Clock className="h-4 w-4" aria-hidden />
              {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
            </div>
            <Button type="submit" className="h-11 rounded-full gap-2">
              <Send className="h-4 w-4" aria-hidden />
              Submit
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {questions.map((question, index) => (
          <article key={question.id} className="rounded-2xl border border-border/70 bg-card p-5">
            <div className="flex gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-relaxed">{question.question_text}</p>
                <div className="mt-4 grid gap-2">
                  {question.options.map((option, optionIndex) => {
                    const letter = String.fromCharCode(65 + optionIndex)
                    return (
                      <label
                        key={`${question.id}-${optionIndex}`}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-border/80 bg-background px-3 py-3 text-sm transition hover:border-primary/40"
                      >
                        <input
                          type="radio"
                          name={`answer_${question.id}`}
                          value={option}
                          defaultChecked={selectedAnswers[question.id] === option}
                          className="mt-1"
                        />
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-xs font-medium">
                          {letter}
                        </span>
                        <span className="leading-relaxed">{option}</span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-border/70 bg-background/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Review your answers before submitting. The exam auto-submits when time reaches zero.
          </p>
          <Button type="submit" className="h-11 rounded-full gap-2">
            <Send className="h-4 w-4" aria-hidden />
            Submit exam
          </Button>
        </div>
      </div>
    </form>
  )
}
