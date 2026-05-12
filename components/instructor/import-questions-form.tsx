"use client"

import { useFormStatus } from "react-dom"
import { FileUp, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"

const FORMAT_EXAMPLE = `1. What is 2 + 2?
A. 3
**B. 4
C. 5
D. 6

2. Capital of France?
A. London
**B. Paris
C. Berlin
D. Madrid

Answer key:
1 B
2 B`

const JSON_EXAMPLE = `[
  {
    "question_text": "What is 2 + 2?",
    "options": ["3", "4", "5", "6"],
    "correct_answer": "B"
  }
]`

type ImportQuestionsFormProps = {
  examId: string
  importAction: (formData: FormData) => Promise<void>
}

function PasteSubmitButton() {
  const { pending } = useFormStatus()
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-11 rounded-xl bg-[#34c759] text-white hover:bg-[#2db04a] disabled:opacity-60"
    >
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          Adding…
        </>
      ) : (
        "Add questions to exam"
      )}
    </Button>
  )
}

export function ImportQuestionsForm({ examId, importAction }: ImportQuestionsFormProps) {
  return (
    <div className="w-full max-w-3xl rounded-2xl border border-black/[0.08] bg-[#fafafa] p-5 ring-1 ring-black/[0.03]">
      <h3 className="text-[15px] font-bold text-[#1d1d1f]">Paste questions</h3>
      <p className="mt-1 text-xs leading-relaxed text-[#86868b]">
        Use numbered questions and choices labeled{" "}
        <span className="font-mono text-[11px]">A.</span> <span className="font-mono text-[11px]">B.</span> … (at least two
        options).         Mark the correct choice by putting <span className="font-mono text-[11px]">**</span> right before the letter, e.g.{" "}
        <span className="font-mono text-[11px]">**C. 404</span> — not <span className="font-mono text-[11px]">**C.**</span> (that breaks the parser). Or use an{" "}
        <span className="font-mono text-[11px]">Answer key:</span> block. JSON paste is also supported — see example.
      </p>

      <form action={importAction} className="mt-4 space-y-3">
        <input type="hidden" name="exam_id" value={examId} />
        <label htmlFor={`pasted_questions_${examId}`} className="sr-only">
          Question text to import
        </label>
        <textarea
          id={`pasted_questions_${examId}`}
          name="pasted_questions"
          rows={12}
          spellCheck={false}
          placeholder={`Example:\n\n${FORMAT_EXAMPLE}`}
          className="w-full resize-y rounded-xl border border-black/10 bg-white px-4 py-3 font-mono text-[13px] leading-relaxed text-[#1d1d1f] outline-none transition placeholder:text-[#c7c7cc] focus:border-[#007aff] focus:ring-4 focus:ring-[#007aff]/10"
        />
        <PasteSubmitButton />
      </form>

      <details className="mt-4 rounded-xl border border-black/[0.06] bg-white px-4 py-3">
        <summary className="cursor-pointer text-xs font-semibold text-[#007aff]">Text format example</summary>
        <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-[#f5f5f7] p-3 text-[11px] leading-relaxed text-[#3a3a3c]">
          {FORMAT_EXAMPLE}
        </pre>
      </details>

      <details className="mt-2 rounded-xl border border-black/[0.06] bg-white px-4 py-3">
        <summary className="cursor-pointer text-xs font-semibold text-[#007aff]">JSON format example</summary>
        <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-[#f5f5f7] p-3 text-[11px] leading-relaxed text-[#3a3a3c]">
          {JSON_EXAMPLE}
        </pre>
      </details>

      <div className="mt-5 border-t border-black/[0.06] pt-4">
        <p className="text-xs font-medium text-[#86868b]">Upload a file instead</p>
        <form action={importAction} className="mt-2">
          <input type="hidden" name="exam_id" value={examId} />
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-medium text-[#1d1d1f] transition hover:bg-[#f5f5f7]">
            <FileUp className="h-4 w-4 text-[#007aff]" aria-hidden />
            Choose .txt, .json, or .docx
            <input
              type="file"
              name="file"
              accept="application/json,text/plain,.json,.txt,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) e.currentTarget.form?.requestSubmit()
                e.target.value = ""
              }}
            />
          </label>
        </form>
      </div>
    </div>
  )
}
