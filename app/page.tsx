'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase, Resource } from '@/lib/supabase'

const TAGS = ['design', 'product', 'tech', 'career', 'general'] as const
type Tag = typeof TAGS[number]

const TAG_COLORS: Record<Tag, string> = {
  design:  'bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/30',
  product: 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/30',
  tech:    'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30',
  career:  'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30',
  general: 'bg-zinc-500/20 text-zinc-300 ring-1 ring-zinc-500/30',
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

const EMPTY_FORM = { title: '', url: '', tag: 'general' as Tag, submitted_by: '' }

export default function Home() {
  const [form, setForm] = useState(EMPTY_FORM)
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchResources = useCallback(async () => {
    const { data, error } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setError(`Load failed: ${error.message} (code: ${error.code})`)
    } else {
      setResources(data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchResources()
  }, [fetchResources])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim() || !form.url.trim() || !form.submitted_by.trim()) {
      setError('Please fill in all fields.')
      return
    }

    setSubmitting(true)
    setError(null)

    const { error } = await supabase.from('resources').insert([{
      title: form.title.trim(),
      url: form.url.trim(),
      tag: form.tag,
      submitted_by: form.submitted_by.trim(),
    }])

    if (error) {
      setError(`Submit failed: ${error.message} (code: ${error.code})`)
    } else {
      setForm(EMPTY_FORM)
      await fetchResources()
    }

    setSubmitting(false)
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 px-4 py-12">
      <div className="max-w-2xl mx-auto space-y-10">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Resource Drop</h1>
          <p className="text-zinc-400 mt-1 text-sm">Share useful links with the crew.</p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Title</label>
              <input
                type="text"
                placeholder="e.g. Refactoring UI"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">URL</label>
              <input
                type="url"
                placeholder="https://..."
                value={form.url}
                onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Tag</label>
              <select
                value={form.tag}
                onChange={e => setForm(f => ({ ...f, tag: e.target.value as Tag }))}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {TAGS.map(t => (
                  <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-zinc-400 uppercase tracking-wide">Your Name</label>
              <input
                type="text"
                placeholder="e.g. Alex"
                value={form.submitted_by}
                onChange={e => setForm(f => ({ ...f, submitted_by: e.target.value }))}
                className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-colors"
          >
            {submitting ? 'Dropping...' : 'Drop It'}
          </button>
        </form>

        {/* Feed */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">
            {loading ? 'Loading...' : `${resources.length} resource${resources.length !== 1 ? 's' : ''}`}
          </h2>

          {!loading && resources.length === 0 && (
            <p className="text-zinc-500 text-sm">No resources yet. Drop the first one above.</p>
          )}

          {resources.map(r => (
            <div
              key={r.id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl px-5 py-4 flex items-start justify-between gap-4 hover:border-zinc-700 transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-white hover:text-indigo-400 transition-colors leading-snug block truncate"
                >
                  {r.title}
                </a>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TAG_COLORS[r.tag as Tag] ?? TAG_COLORS.general}`}>
                    {r.tag}
                  </span>
                  <span className="text-xs text-zinc-500">by {r.submitted_by}</span>
                </div>
              </div>
              <span className="text-xs text-zinc-600 whitespace-nowrap shrink-0 pt-0.5">
                {relativeTime(r.created_at)}
              </span>
            </div>
          ))}
        </section>
      </div>
    </main>
  )
}
