import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../contexts/ThemeContext'
import { EnhancedColorPicker } from '../components/EnhancedColorPicker'
import { billApi } from '../utils/api'

const themeOptions = [
  { id: 'light' as const, name: '浅色', color: '#FFFFFF', preview: 'bg-white' },
  { id: 'dark' as const, name: '深色', color: '#1F2937', preview: 'bg-gray-800' },
  { id: 'blue' as const, name: '蓝色', color: '#2563EB', preview: 'bg-blue-600' },
  { id: 'green' as const, name: '绿色', color: '#10B981', preview: 'bg-green-600' },
]

export function Settings() {
  const { t, i18n } = useTranslation()
  const { theme, setTheme } = useTheme()
  const [exporting, setExporting] = useState(false)
  const [backingUp, setBackingUp] = useState(false)

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('app-language', lang)
  }

  const handleExportData = async () => {
    try {
      setExporting(true)
      const csvData = await billApi.exportToCSV()
      
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const timestamp = new Date().toISOString().slice(0, 10)
      link.download = `finance_export_${timestamp}.csv`
      link.href = url
      link.click()
      URL.revokeObjectURL(url)
      
      alert(t('common.success') + '!')
    } catch (error) {
      console.error('Failed to export data:', error)
      alert(t('common.error') + ': ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setExporting(false)
    }
  }

  const handleBackupData = async () => {
    try {
      setBackingUp(true)
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
      const backupPath = `finance_backup_${timestamp}.db`
      
      await billApi.backupData(backupPath)
      alert(t('common.success') + '!')
    } catch (error) {
      console.error('Failed to backup data:', error)
      alert(t('common.error') + ': ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setBackingUp(false)
    }
  }

  const handleClearData = async () => {
    if (window.confirm(t('bills.confirmDelete'))) {
      if (window.confirm(t('bills.confirmDelete') + '!' )) {
        try {
          await billApi.deleteAll()
          alert(t('bills.deleteSuccess'))
          window.location.reload()
        } catch (error) {
          console.error('Failed to clear data:', error)
          alert(t('common.error') + ': ' + (error instanceof Error ? error.message : 'Unknown error'))
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text)' }}>
          {t('settings.theme')}
        </h3>
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              {t('settings.selectTheme')}
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {themeOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setTheme(option.id)}
                  className="p-4 rounded-lg border-2 transition-all"
                  style={{
                    borderColor: theme === option.id ? 'var(--color-primary)' : 'var(--color-border)',
                    boxShadow: theme === option.id ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
                  }}
                >
                  <div 
                    className={`w-full h-16 rounded mb-3 border`} 
                    style={{ backgroundColor: option.color, borderColor: 'var(--color-border)' }}
                  ></div>
                  <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{option.name}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>{option.color}</p>
                </button>
              ))}
            </div>
          </div>

          <EnhancedColorPicker />
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text)' }}>
          {t('settings.language')}
        </h3>
        <div className="space-y-4">
          <button
            onClick={() => handleLanguageChange('zh-CN')}
            className="w-full flex items-center justify-between p-4 rounded-lg transition-all"
            style={{
              backgroundColor: i18n.language === 'zh-CN' ? 'var(--color-bg-secondary)' : 'var(--color-bg)',
              border: `1px solid ${i18n.language === 'zh-CN' ? 'var(--color-primary)' : 'var(--color-border)'}`,
            }}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🇨🇳</span>
              <div className="text-left">
                <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{t('settings.simplifiedChinese')}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>Chinese (Simplified)</p>
              </div>
            </div>
            {i18n.language === 'zh-CN' && (
              <span style={{ color: 'var(--color-primary)' }}>✓</span>
            )}
          </button>
          <button
            onClick={() => handleLanguageChange('en-US')}
            className="w-full flex items-center justify-between p-4 rounded-lg transition-all"
            style={{
              backgroundColor: i18n.language === 'en-US' ? 'var(--color-bg-secondary)' : 'var(--color-bg)',
              border: `1px solid ${i18n.language === 'en-US' ? 'var(--color-primary)' : 'var(--color-border)'}`,
            }}
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">🇺🇸</span>
              <div className="text-left">
                <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{t('settings.english')}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>English (US)</p>
              </div>
            </div>
            {i18n.language === 'en-US' && (
              <span style={{ color: 'var(--color-primary)' }}>✓</span>
            )}
          </button>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text)' }}>
          {t('settings.dataManagement')}
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg" style={{ border: `1px solid var(--color-border)` }}>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{t('settings.exportData')}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{t('settings.exportDesc')}</p>
            </div>
            <button
              onClick={handleExportData}
              disabled={exporting}
              className="btn-secondary text-sm"
            >
              {exporting ? '...' : t('bills.export')}
            </button>
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg" style={{ border: `1px solid var(--color-border)` }}>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--color-text)' }}>{t('settings.backupData')}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{t('settings.backupDesc')}</p>
            </div>
            <button
              onClick={handleBackupData}
              disabled={backingUp}
              className="btn-secondary text-sm"
            >
              {backingUp ? '...' : t('settings.backupData')}
            </button>
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg" style={{ border: '1px solid var(--color-danger)', backgroundColor: 'rgba(239, 68, 68, 0.05)' }}>
            <div>
              <p className="text-sm font-medium" style={{ color: 'var(--color-danger)' }}>{t('settings.clearData')}</p>
              <p className="text-xs" style={{ color: 'var(--color-danger)' }}>{t('settings.clearDesc')}</p>
            </div>
            <button
              onClick={handleClearData}
              className="text-white px-4 py-2 rounded text-sm hover:opacity-90 transition-opacity"
              style={{ backgroundColor: 'var(--color-danger)' }}
            >
              {t('common.delete')}
            </button>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text)' }}>
          {t('settings.about')}
        </h3>
        <div className="space-y-4 text-sm">
          <div className="flex justify-between py-2" style={{ borderBottom: `1px solid var(--color-border)` }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>App Name</span>
            <span className="font-medium" style={{ color: 'var(--color-text)' }}>{t('app.name')}</span>
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: `1px solid var(--color-border)` }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>{t('settings.title')}</span>
            <span className="font-medium" style={{ color: 'var(--color-text)' }}>{t('app.version')}</span>
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: `1px solid var(--color-border)` }}>
            <span style={{ color: 'var(--color-text-secondary)' }}>{t('settings.techStack')}</span>
            <span className="font-medium" style={{ color: 'var(--color-text)' }}>React + Tauri + SQLite</span>
          </div>
          <div className="flex justify-between py-2">
            <span style={{ color: 'var(--color-text-secondary)' }}>{t('settings.developer')}</span>
            <span className="font-medium" style={{ color: 'var(--color-text)' }}>Finance Team</span>
          </div>
        </div>
      </div>
    </div>
  )
}
