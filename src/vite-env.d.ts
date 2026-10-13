/// <reference types="vite/client" />

// assetsInclude 让这些文件能被发射成资产，但 TS 还不知道 `?url` 导入的类型。
declare module '*.gp?url' {
  const url: string
  export default url
}
declare module '*.gp3?url' {
  const url: string
  export default url
}
declare module '*.gp4?url' {
  const url: string
  export default url
}
declare module '*.gp5?url' {
  const url: string
  export default url
}
declare module '*.gpx?url' {
  const url: string
  export default url
}
