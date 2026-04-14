import { useState, useEffect } from 'react'
import './index.css'
import './i18n'
import i18n from 'i18next'
import { Dashboard } from './pages/Dashboard'
import { BillManagement } from './pages/BillManagement'
import { AnalysisReports } from './pages/AnalysisReports'
import { Settings } from './pages/Settings'
import { ThemeProvider } from './contexts/ThemeContext'
import { billApi } from './utils/api'
import { useTranslation } from 'react-i18next'

type Page = 'dashboard' | 'bills' | 'reports' | 'settings'

function adjustColor(color: string, amount: number): string {
  const hex = color.replace('#', '')
  const num = parseInt(hex, 16)
  const r = Math.min(255, Math.max(0, (num >> 16) + amount))
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amount))
  const b = Math.min(255, Math.max(0, (num & 0x0000FF) + amount))
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

function App() {
  const { t } = useTranslation()
  const [currentPage, setCurrentPage] = useState<Page>('dashboard')
  const [balance, setBalance] = useState<number>(0)

  useEffect(() => {
    const loadBalance = async () => {
      try {
        const stats = await billApi.getStats()
        setBalance(stats.balance)
      } catch (error) {
        console.error('Failed to load balance:', error)
      }
    }
    loadBalance()

    const handleNavigate = (event: CustomEvent<Page>) => {
      setCurrentPage(event.detail)
    }

    window.addEventListener('navigate', handleNavigate as EventListener)
    return () => window.removeEventListener('navigate', handleNavigate as EventListener)
  }, [])

  const navItems = [
    { id: 'dashboard' as Page, label: t('nav.dashboard'), icon: '▦' },
    { id: 'bills' as Page, label: t('nav.bills'), icon: '☰' },
    { id: 'reports' as Page, label: t('nav.analysis'), icon: '◬' },
    { id: 'settings' as Page, label: t('nav.settings'), icon: '⚙' },
  ]

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />
      case 'bills':
        return <BillManagement />
      case 'reports':
        return <AnalysisReports />
      case 'settings':
        return <Settings />
      default:
        return <Dashboard />
    }
  }

  return (
    <ThemeProvider>
      <div className="flex min-h-screen" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
        <aside className="w-64 border-r flex flex-col" style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
          <div className="p-8 border-b" style={{ borderColor: 'var(--color-border)' }}>
            <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--color-text)' }}>
              {t('app.name')}
            </h1>
            <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>Finance Analyzer</p>
          </div>

          <nav className="flex-1 p-4">
            <div className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCurrentPage(item.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-200"
                  style={{
                    backgroundColor: currentPage === item.id ? 'var(--color-bg-secondary)' : 'transparent',
                    color: currentPage === item.id ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                    borderLeft: currentPage === item.id ? '2px solid var(--color-primary)' : '2px solid transparent',
                  }}
                >
                  <span className="text-lg w-6 text-center">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </nav>

          <div className="p-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <div className="rounded-lg p-4 text-white" style={{ background: `linear-gradient(135deg, var(--color-primary), ${adjustColor(getComputedStyle(document.documentElement).getPropertyValue('--color-primary') || '#2563EB', 20)})` }}>
              <p className="text-xs opacity-80 mb-1">{t('dashboard.balance')}</p>
              <p className="text-2xl font-bold">¥{balance.toFixed(2)}</p>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-auto">
          <header className="border-b px-8 py-6" style={{ backgroundColor: 'var(--color-bg)', borderColor: 'var(--color-border)' }}>
            <div>
              <h2 className="text-2xl font-semibold" style={{ color: 'var(--color-text)' }}>
                {navItems.find(item => item.id === currentPage)?.label}
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                {new Date().toLocaleDateString(i18n.language === 'en-US' ? 'en-US' : 'zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </header>

          <div className="p-8">
            {renderPage()}
          </div>
        </main>
      </div>
    </ThemeProvider>
  )
}

export default App
