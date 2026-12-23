import { DemoNote } from '@/components/common/ui'

/** Clear, honest notice displayed when a live-API governance page is opened while VITE_USE_MOCK=true. */
export function LiveModeNotice({ feature }) {
  return (
    <DemoNote className="mb-5">
      <b>{feature} requires the live backend API.</b> Connect MongoDB Atlas in <code>shopa2z/server/.env</code>, start the backend server, and set <code>VITE_USE_MOCK=false</code> in <code>shopa2z/.env.local</code>. No fake data is shown here.
    </DemoNote>
  )
}
