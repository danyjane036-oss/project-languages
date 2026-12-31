import { useState } from 'react'
import { BackLink, Bar, Card, LANG_COLOR } from '../../components/ui'
import { Btn, H2, PhrasePractice, PhraseRow } from '../../components/en'
import { Finds } from '../../components/Finds'
import { phrases, phraseThemes } from '../../data/en/phrases'
import { cardId, duePhrases, isNew, warmUp } from '../../lib/en'
import { useCardMap } from '../../lib/hooks'
import type { Card as SrsCard } from '../../lib/db'

const TODAY = 'today'

export default function EnVocabulary() {
  const cards = useCardMap('vocab')
  const [set, setSet] = useState({ theme: TODAY, run: 0 })
  const [shelf, setShelf] = useState(phraseThemes[0].id)
  const due = cards ? duePhrases(cards).length : 0
  const known = cards ? phrases.filter((p) => !isNew(cards, p)).length : 0
  const start = (theme: string) => {
    setSet((s) => ({ theme, run: s.run + 1 }))
    if (theme !== TODAY) setShelf(theme)
  }
  const toPractice = (theme: string) => {
    start(theme)
    document.getElementById('practise')?.scrollIntoView({ block: 'start' })
  }
  const shelfName = phraseThemes.find((t) => t.id === shelf)!.name

  return (
    <>
      <div className="flex flex-wrap gap-5">
        <Card className="flex flex-[2_1_460px] flex-col gap-4 px-6 py-6 sm:px-9 sm:py-8">
          <BackLink to="/en">English</BackLink>
          <h1 className="m-0 text-3xl font-extrabold sm:text-[40px]">Vocabulary</h1>
          <p className="m-0 max-w-[620px] leading-relaxed text-[#3E3A36]">
            Every phrase you save in a weekly lesson lands here, next to everyday phrases sorted by theme. Review what is due, then use it in a sentence of your own.
          </p>
          <div className="mt-auto flex items-center gap-3">
            <div className="flex-1">
              <Bar pct={(known / phrases.length) * 100} color={LANG_COLOR.en} />
            </div>
            <span className="text-sm font-extrabold">
              {known} of {phrases.length} in your bank
            </span>
          </div>
        </Card>
        <Card className="flex flex-[1_1_300px] flex-col gap-3 !bg-sun px-7 py-7">
          <p className="m-0 flex items-baseline gap-3">
            <b className="text-[56px] font-extrabold leading-none">{due}</b>
            <span className="text-lg font-extrabold">{due === 1 ? 'phrase due today' : 'phrases due today'}</span>
          </p>
          <p className="m-0 text-sm font-semibold text-[#4A3B00]">{due ? 'These are the ones you are about to forget.' : 'Nothing is due, so today’s set brings you five new ones.'}</p>
          <Btn dark className="mt-auto self-start" onClick={() => toPractice(TODAY)}>
            {due ? 'Review now' : 'Learn five new ones'}
          </Btn>
        </Card>
      </div>

      <Finds lang="en" />

      <div id="practise" className="-mb-5" />
      <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
        <H2>Practise</H2>
        <Chips items={[{ id: TODAY, name: 'Today' }, ...phraseThemes]} value={set.theme} onChange={start} label="Choose a set" />
        {cards && <PracticeSet key={`${set.theme}-${set.run}`} theme={set.theme} cards={cards} />}
      </Card>

      <Card className="flex flex-col gap-4 px-5 py-6 sm:px-8 sm:py-7">
        <H2>Phrases by theme</H2>
        <Chips items={phraseThemes.map((t) => ({ ...t, count: phrases.filter((p) => p.theme === t.id).length }))} value={shelf} onChange={setShelf} label="Choose a theme" />
        <ul className="m-0 grid list-none grid-cols-1 gap-x-9 p-0 lg:grid-cols-2">
          {phrases
            .filter((p) => p.theme === shelf)
            .map((p) => (
              <PhraseRow key={p.id} p={p} />
            ))}
        </ul>
        <Btn className="self-start" onClick={() => toPractice(shelf)}>
          Practise {shelfName.toLowerCase()}
        </Btn>
      </Card>
    </>
  )
}

/** Fixes the list when the set starts, so grading a card does not reshuffle it. */
function PracticeSet({ theme, cards }: { theme: string; cards: Map<string, SrsCard> }) {
  const [items] = useState(() => {
    if (theme === TODAY) return warmUp(cards, [])
    const now = Date.now()
    const wait = (id: string) => cards.get(id)?.due ?? now // due first, then new, then the ones that can wait
    return phrases.filter((p) => p.theme === theme).sort((a, b) => wait(cardId(a)) - wait(cardId(b)))
  })
  return <PhrasePractice items={items} empty="Nothing is due today. Pick a theme to practise." />
}

function Chips({ items, value, onChange, label }: { items: { id: string; name: string; count?: number }[]; value: string; onChange: (id: string) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`min-h-11 rounded-full border-2 px-4 py-2 text-sm font-bold ${value === t.id ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
        >
          {t.name}
          {t.count != null && <span className="ml-1.5 font-semibold">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}
