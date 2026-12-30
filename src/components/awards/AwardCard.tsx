import type { ReactNode } from 'react'

/** One bordered award block in the Season Awards grid: a quiet eyebrow and the award's content. */
export function AwardCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="border border-border bg-surface p-4 shadow-sm">
      <h3 className="text-[11px] font-bold uppercase tracking-widest text-muted">{label}</h3>
      <div className="mt-2 space-y-1.5">{children}</div>
    </section>
  )
}
