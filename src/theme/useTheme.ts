import { useCallback, useEffect, useState } from 'react'

/**
 * 深浅两套主题。见 docs/adr/0002。
 * 首次访问跟随系统，之后以显式选择为准。
 */
export type Theme = 'studio' | 'paper'

const STORAGE_KEY = 'guitar-site.theme'

function systemTheme(): Theme {
  // 系统偏好只读一次，用来定初值；之后用户的显式选择优先。
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'paper' : 'studio'
}

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value === 'studio' || value === 'paper' ? value : null
  } catch {
    // 隐私模式或站点数据被禁时 localStorage 会抛，退回系统偏好即可。
    return null
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => storedTheme() ?? systemTheme())

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('theme-studio', 'theme-paper')
    root.classList.add(`theme-${theme}`)
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // 存不下也不影响本次会话，主题照样生效。
    }
  }, [theme])

  const toggle = useCallback(() => {
    setTheme((prev) => (prev === 'studio' ? 'paper' : 'studio'))
  }, [])

  return { theme, setTheme, toggle }
}
