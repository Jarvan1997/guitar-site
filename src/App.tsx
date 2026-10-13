import { createHashRouter, RouterProvider } from 'react-router-dom'
import { BrowsePage } from '@/features/browse/BrowsePage'
import { GraphPage } from '@/features/graph/GraphPage'
import { DataPage } from '@/features/mastery/DataPage'
import { AppLayout } from '@/routes/AppLayout'
import { DevPlayerPage } from '@/routes/DevPlayerPage'
import { UnitPage } from '@/routes/UnitPage'

/**
 * 用 hash 路由：纯静态站没有服务端改写，打开 dist/index.html 也能直接跑。
 * 首页 = 推荐路径（见 docs/adr/0004）。
 */
const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <GraphPage /> },
      { path: 'browse', element: <BrowsePage /> },
      { path: 'data', element: <DataPage /> },
      { path: 'u/:unitId', element: <UnitPage /> },
      { path: 'dev/player', element: <DevPlayerPage /> },
    ],
  },
])

export function App() {
  return <RouterProvider router={router} />
}
