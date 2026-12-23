import { BrowserRouter } from 'react-router-dom'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { AuthProvider } from '@/context/AuthContext'
import { ShopProvider } from '@/context/ShopContext'
import { ToastProvider } from '@/context/ToastContext'
import { AppRoutes } from '@/routes/AppRoutes'

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider><AuthProvider><ShopProvider><AppRoutes /></ShopProvider></AuthProvider></ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
