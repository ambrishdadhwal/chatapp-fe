import { useState } from 'react'
import {
  AlignLeft,
  Bold,
  Camera,
  Film,
  Headphones,
  Italic,
  Link,
  List,
  ListOrdered,
  MessageSquareQuote,
  Redo2,
  Strikethrough,
  Undo2,
} from 'lucide-react'

export function ArticleEditorPage() {
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [body, setBody] = useState('')

  return (
    <div className="pb-20 xl:pb-0">
      <section className="panel overflow-hidden p-0">
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700 md:px-6">
          <span className="pill text-[11px]">Saved</span>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-secondary rounded-xl px-4 py-2">Preview</button>
            <button type="button" className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600">
              Continue
            </button>
          </div>
        </header>

        <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-700 md:px-6">
          <div className="flex flex-wrap items-center gap-2 text-slate-500 dark:text-slate-400">
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Undo2 className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Redo2 className="size-4" /></button>
            <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Bold className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Italic className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Strikethrough className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Link className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Camera className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Headphones className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><Film className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><MessageSquareQuote className="size-4" /></button>
            <div className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-700" />
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><List className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><ListOrdered className="size-4" /></button>
            <button type="button" className="rounded-lg p-2 transition hover:bg-slate-100 dark:hover:bg-slate-800"><AlignLeft className="size-4" /></button>
          </div>
        </div>

        <div className="space-y-5 px-6 py-6 md:px-10 md:py-8">
          <div className="space-y-3">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Title"
              className="w-full border-none bg-transparent p-0 font-['Space_Grotesk'] text-4xl font-bold tracking-tight text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            <input
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="Add a subtitle..."
              className="w-full border-none bg-transparent p-0 text-2xl text-slate-500 outline-none placeholder:text-slate-400 dark:text-slate-300 dark:placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">By you</span>
            <button
              type="button"
              className="rounded-full border border-slate-300 px-3 py-1.5 text-slate-600 transition hover:border-slate-400 hover:text-slate-800 dark:border-slate-700 dark:text-slate-300"
            >
              + Add co-author
            </button>
          </div>

          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Start writing..."
            className="min-h-[420px] w-full resize-y border-none bg-transparent p-0 text-lg leading-8 text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200 dark:placeholder:text-slate-500"
          />
        </div>
      </section>
    </div>
  )
}
