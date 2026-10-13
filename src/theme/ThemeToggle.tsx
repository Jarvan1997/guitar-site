import { useTheme } from './useTheme'

/** 深浅切换。两套主题的名字就是它们的身份：录音棚 / 谱纸。 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()

  return (
    <button type="button" className="chip" onClick={toggle} title="切换深浅主题">
      {theme === 'studio' ? '录音棚 · 深' : '谱纸 · 浅'}
    </button>
  )
}
