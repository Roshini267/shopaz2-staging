/** Illustrated scene: soft sky, hills and a 3D subject. Used where no licensed photo is available. */
export function SceneArt({ sky = ['#e3f0ff', '#9cc4ee'], image, className = '' }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(180deg, ${sky[0]}, ${sky[1]})` }} aria-hidden>
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <circle cx="322" cy="50" r="24" fill="#fff" opacity=".7" />
        <path d="M0 150q60-60 130-22t120-20 150 24v88H0z" fill="#fff" opacity=".35" />
        <path d="M0 180q80-46 170-16t230-18v74H0z" fill="#26865c" opacity=".35" />
        <path d="M0 202q110-28 210-8t190-12v38H0z" fill="#073b2c" opacity=".5" />
      </svg>
      {image && <img src={image} alt="" loading="lazy" className="absolute bottom-[8%] left-1/2 h-[66%] -translate-x-1/2 object-contain drop-shadow-lg" />}
    </div>
  )
}
