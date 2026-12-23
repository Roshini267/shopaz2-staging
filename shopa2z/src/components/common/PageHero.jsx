import { Breadcrumbs } from './ui'

/** Dark green banner used at the top of section landing pages. `image` fills the right half; `art` keeps its natural shape. */
export function PageHero({ eyebrow, title, accent, text, image, imageClass = '', art, children, side }) {
  return (
    <section className="hero-bg relative overflow-hidden text-white">
      {art && (
        <div className="wrap absolute inset-0 hidden md:block" aria-hidden>
          <div className="absolute inset-y-6 right-4 w-[38%] overflow-hidden rounded-3xl sm:right-6 lg:right-8">
            <img src={art} alt="" className="absolute inset-0 size-full scale-125 object-cover blur-2xl" />
            <img src={art} alt="" className="relative mx-auto h-full w-auto [mask-image:linear-gradient(90deg,transparent,#000_16%,#000_84%,transparent)]" />
          </div>
        </div>
      )}
      {image && (
        <div className="absolute inset-y-0 right-0 hidden w-[52%] md:block" aria-hidden>
          <img src={image} alt="" className={`size-full object-cover [mask-image:linear-gradient(90deg,transparent,#000_55%)] ${imageClass}`} />
        </div>
      )}
      <div className="wrap relative flex min-h-[250px] flex-col justify-center py-10 sm:py-12">
        <div className={side ? 'grid items-center gap-8 lg:grid-cols-[1fr_420px]' : 'max-w-xl'}>
          <div>
            {eyebrow && <p className="mb-2 text-[13px] font-semibold tracking-[.16em] text-white/85 uppercase">{eyebrow}</p>}
            <h1 className="text-[32px] leading-[1.08] sm:text-[44px]">{title} {accent && <span className="text-gold">{accent}</span>}</h1>
            {text && <p className="mt-3 max-w-lg text-base text-white/90 sm:text-lg">{text}</p>}
            {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
          </div>
          {side}
        </div>
      </div>
    </section>
  )
}

/** Plain page header for shopping and utility pages. */
export const PageHead = ({ title, text, crumbs, children }) => (
  <div className="mb-6">
    <Breadcrumbs items={crumbs ?? [{ label: title }]} />
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[28px] leading-tight sm:text-[34px]">{title}</h1>{text && <p className="mt-1 max-w-2xl text-sub">{text}</p>}</div>{children}</div>
  </div>
)
