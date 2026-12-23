import { Component } from 'react'

export class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="grid min-h-dvh place-items-center bg-ivory p-6 text-center">
        <div><img src="/assets/logo/logo-dark.svg" alt="ShopA2Z" className="mx-auto mb-6 h-14" /><h1 className="text-2xl">This page stopped working</h1><p className="mt-2 text-sub">Reload to carry on. Your cart is saved.</p><button onClick={() => window.location.assign('/')} className="mt-5 rounded-xl bg-brand px-6 py-3 font-bold text-white">Reload ShopA2Z</button></div>
      </div>
    )
  }
}
