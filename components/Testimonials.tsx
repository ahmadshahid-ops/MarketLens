import { Quote } from "lucide-react";
import { testimonials } from "../content/testimonials";
import { sampleTestimonials } from "../content/sampleTestimonials";
import { FEEDBACK_URL } from "../lib/site";

interface Card { quote: string; name: string; caption?: string; sample?: boolean }

/**
 * Real testimonials only on a live site. While running `npm run dev` with no real entries, labelled samples are shown
 * so the layout can be previewed. In a production build the samples are never included.
 */
export default function Testimonials() {
  const real: Card[] = testimonials.map(t => ({ quote: t.quote, name: t.name, caption: [t.role, t.business].filter(Boolean).join(", ") }));
  const preview = process.env.NODE_ENV !== "production" && real.length === 0;
  const cards: Card[] = preview ? sampleTestimonials.map(t => ({ quote: t.quote, name: t.name, caption: t.role, sample: true })) : real;
  if (cards.length === 0 && !FEEDBACK_URL) return null;
  return (
    <section className="border-t border-line bg-white">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <h2 className="text-xl font-semibold tracking-tight">What people say</h2>
        {preview && <p className="mt-2 text-xs text-amber-800">Preview only: these are placeholders and will not appear on the live site. Add real ones in content/testimonials.ts.</p>}
        {cards.length > 0 ? (
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {cards.map(t => (
              <figure key={t.name + t.quote} className="rounded-lg border border-line p-5">
                <div className="flex items-center justify-between"><Quote className="h-4 w-4 text-accent" strokeWidth={1.8} />
                  {t.sample && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-800">Sample</span>}</div>
                <blockquote className="mt-3 text-sm leading-relaxed">{t.quote}</blockquote>
                <figcaption className="mt-4 text-xs text-muted"><span className="font-medium text-ink">{t.name}</span>{t.caption && <> · {t.caption}</>}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="mt-3 max-w-xl text-sm text-muted">MarketLens is new. If you use it to test a business idea, we would like to hear how it went.</p>
        )}
        {FEEDBACK_URL && <a href={FEEDBACK_URL} className="mt-6 inline-block rounded-md border border-line px-4 py-2 text-sm hover:border-ink">Share your experience</a>}
        {!preview && cards.length > 0 && <p className="mt-6 text-xs text-muted">Shared with permission.</p>}
      </div>
    </section>
  );
}
