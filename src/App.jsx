import { useEffect, useState } from 'react'
import Scene, { DEAL_MS } from './Scene.jsx'
import { draw, meaning, verdict } from './tarot.js'

export default function App() {
  const [question, setQuestion] = useState('')
  const [spread, setSpread] = useState({ id: 0, cards: [], question: '' })
  const [revealed, setRevealed] = useState(false)
  const dealing = spread.id > 0 && !revealed

  useEffect(() => {
    if (!spread.id) return
    const timer = setTimeout(() => setRevealed(true), DEAL_MS)
    return () => clearTimeout(timer)
  }, [spread.id])

  function submit(event) {
    event.preventDefault()
    if (!question.trim()) return
    setRevealed(false)
    setSpread({ id: spread.id + 1, cards: draw(), question: question.trim() })
  }

  const result = revealed && verdict(spread.cards)

  return (
    <main className="flex h-dvh flex-col text-amber-50 lg:flex-row">
      <div className="min-h-0 flex-1" aria-hidden="true">
        <Scene cards={spread.cards} dealId={spread.id} />
      </div>

      <section className="max-h-[55dvh] overflow-y-auto border-t border-amber-200/20 bg-violet-950/40 p-5 lg:max-h-none lg:w-[26rem] lg:border-t-0 lg:border-l">
        <h1 className="mb-4 font-serif text-2xl text-amber-200">Маг и карты</h1>

        <form onSubmit={submit} className="space-y-3">
          <label htmlFor="question" className="block text-sm text-violet-200">
            Задайте любой вопрос
          </label>
          <input
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Упадёт ли прод в 2027 году?"
            maxLength={200}
            required
            className="w-full rounded-lg border border-violet-400/40 bg-black/40 px-3 py-2 outline-none focus:border-amber-300"
          />
          <button
            disabled={dealing}
            className="w-full rounded-lg bg-amber-400 px-4 py-2 font-semibold text-violet-950 transition hover:bg-amber-300 disabled:opacity-50"
          >
            {dealing ? 'Маг тянет карты…' : 'Сделать расклад'}
          </button>
        </form>

        <div aria-live="polite">
          {result && (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-amber-300/40 bg-black/30 p-4">
                <p className="text-sm break-words text-violet-300">«{spread.question}»</p>
                <p className="mt-1 font-serif text-3xl text-amber-200">{result.answer}</p>
                <p className="mt-1 text-sm">{result.advice}</p>
              </div>
              {spread.cards.map((card) => (
                <article key={card.name}>
                  <h2 className="font-serif text-lg text-amber-100">
                    {card.position}: {card.icon} {card.name}
                    {card.reversed && <span className="text-sm text-rose-300"> (перевёрнута)</span>}
                  </h2>
                  <p className="text-sm text-violet-100">{meaning(card)}.</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
