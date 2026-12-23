import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => { document.title = title ? `${title} | ShopA2Z` : 'ShopA2Z | Everything You Need. One Destination.' }, [title])
}
