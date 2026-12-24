import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => { document.title = title ? `${title} | ShopEZ` : 'ShopEZ | Everything You Need. One Destination.' }, [title])
}
