import { createContext, useState, useEffect, ReactNode } from 'react'

type Theme = 'light' | 'dark' | 'blue' | 'green' | 'custom'

interface ThemeColors {
  primary: string
  success: string
  danger: string
  warning: string
  bg: string
  bgSecondary: string
  text: string
  textSecondary: string
  border: string
}

interface ThemeContextType {
  theme: Theme
  customColor: string
  colors: ThemeColors
  setTheme: (theme: Theme) => void
  setCustomColor: (color: string) => void
}

const themes: Record<Theme, ThemeColors> = {
  light: {
    primary: '#2563EB',
    success: '#10B981',
    danger: '#EF4444',
    warning: '#F59E0B',
    bg: '#FFFFFF',
    bgSecondary: '#F9FAFB',
    text: '#1F2937',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
  },
  dark: {
    primary: '#60A5FA',
    success: '#34D399',
    danger: '#F87171',
    warning: '#FBBF24',
    bg: '#111827',
    bgSecondary: '#1F2937',
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    border: '#374151',
  },
  blue: {
    primary: '#2563EB',
    success: '#10B981',
    danger: '#EF4444',
    warning: '#F59E0B',
    bg: '#EFF6FF',
    bgSecondary: '#DBEAFE',
    text: '#1E40AF',
    textSecondary: '#3B82F6',
    border: '#BFDBFE',
  },
  green: {
    primary: '#10B981',
    success: '#059669',
    danger: '#EF4444',
    warning: '#F59E0B',
    bg: '#ECFDF5',
    bgSecondary: '#D1FAE5',
    text: '#065F46',
    textSecondary: '#10B981',
    border: '#A7F3D0',
  },
  custom: {
    primary: '#2563EB',
    success: '#10B981',
    danger: '#EF4444',
    warning: '#F59E0B',
    bg: '#FFFFFF',
    bgSecondary: '#F9FAFB',
    text: '#1F2937',
    textSecondary: '#6B7280',
    border: '#E5E7EB',
  },
}

// eslint-disable-next-line react-refresh/only-export-components
export const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem('app-theme')
    return (saved as Theme) || 'light'
  })

  const [customColor, setCustomColor] = useState<string>(() => {
    const saved = localStorage.getItem('app-custom-color')
    return saved || '#2563EB'
  })

  useEffect(() => {
    localStorage.setItem('app-theme', theme)
    localStorage.setItem('app-custom-color', customColor)
    
    const colors = theme === 'custom' 
      ? { ...themes.custom, primary: customColor }
      : themes[theme]
    
    const root = document.documentElement
    root.style.setProperty('--color-primary', colors.primary)
    root.style.setProperty('--color-success', colors.success)
    root.style.setProperty('--color-danger', colors.danger)
    root.style.setProperty('--color-warning', colors.warning)
    root.style.setProperty('--color-bg', colors.bg)
    root.style.setProperty('--color-bg-secondary', colors.bgSecondary)
    root.style.setProperty('--color-text', colors.text)
    root.style.setProperty('--color-text-secondary', colors.textSecondary)
    root.style.setProperty('--color-border', colors.border)
    
    document.body.className = theme === 'dark' ? 'dark' : ''
  }, [theme, customColor])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
  }

  const colors = theme === 'custom' 
    ? { ...themes.custom, primary: customColor }
    : themes[theme]

  return (
    <ThemeContext.Provider value={{ theme, customColor, colors, setTheme, setCustomColor }}>
      {children}
    </ThemeContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export { useTheme } from './useTheme'
