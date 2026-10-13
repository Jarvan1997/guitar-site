import { Link, Outlet } from 'react-router-dom'
import { contentProblems } from '@/content/loader'
import { ThemeToggle } from '@/theme/ThemeToggle'

/**
 * 站点外壳：顶栏 + 内容问题横幅 + 主题切换。
 * 主题类挂在 <html> 上，所以这里不用包一层。
 */
export function AppLayout() {
  return (
    <div className="app">
      <header className="topbar">
        <Link className="topbar__title" to="/">
          吉他练习
        </Link>
        <Link className="topbar__link" to="/browse">
          分类
        </Link>
        <Link className="topbar__link" to="/data">
          数据
        </Link>
        <span className="topbar__spacer" />
        <Link className="topbar__link" to="/dev/player">
          播放器冒烟页
        </Link>
        <ThemeToggle />
      </header>

      {/*
        内容有问题时横幅照出来。构建也会因此失败（pnpm build 会跑内容校验），
        但开发时挂在页面上比翻终端快得多。
      */}
      {contentProblems.length > 0 && (
        <div className="content-problems">
          <b>内容有 {contentProblems.length} 个问题</b>（构建会失败，先修掉）：
          <ul>
            {contentProblems.map((problem, i) => (
              <li key={i}>
                <code>{problem.unitId || '(推荐路径)'}</code> {problem.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Outlet />
    </div>
  )
}
