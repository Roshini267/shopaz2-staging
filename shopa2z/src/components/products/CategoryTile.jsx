import { Link } from 'react-router-dom'

export const CategoryTile = ({ to, image, tint, name, children }) => (
  <Link to={to} className="group flex flex-col items-center gap-2 text-center text-sm font-bold sm:text-[15px]">
    <span className="grid h-[72px] w-full max-w-[104px] place-items-center rounded-2xl transition group-hover:-translate-y-0.5 group-hover:shadow-lift" style={{ background: tint }}>{children ?? <img src={image} alt="" className="h-11 max-w-[70%] object-contain transition group-hover:scale-110" />}</span>
    <span className="leading-tight">{name}</span>
  </Link>
)
