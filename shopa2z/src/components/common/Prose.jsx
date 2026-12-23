import { PageHead } from './PageHero'
import { DemoNote } from './ui'

export const LegalPage = ({ title, sections }) => (
  <div className="wrap max-w-3xl py-8"><PageHead title={title} /><DemoNote className="mb-7">This is placeholder text for the demo. Have a lawyer write the final version before launch.</DemoNote><div className="space-y-7">{sections.map(([h, p]) => <section key={h}><h2 className="text-xl">{h}</h2><p className="mt-2 text-[#333733]">{p}</p></section>)}</div></div>
)
