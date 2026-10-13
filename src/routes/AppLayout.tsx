import { Link, Outlet } from 'react-router-dom'
import { ThemeToggle } from '@/theme/ThemeToggle'

/** 站点外壳：顶栏 + 主题切换。主题类挂在 <html> 上，所以这里不用包一层。 */
export function AppLayout() {
  return (
    <div className="app">
      <header className="topbar">
        <Link className="topbar__title" to="/">
          吉他练习
        </Link>
        <span className="topbar__spacer" />
        <Link className="topbar__link" to="/dev/player">
          播放器冒烟页
        </Link>
        <ThemeToggle />
      </header>
      <Outlet />
    </div>
  )
}
