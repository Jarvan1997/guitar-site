import { ScrollMode, type json } from '@coderline/alphatab'

/**
 * alphaTab 设置。
 *
 * `scrollElement` 在官方播放器教程里是当 HTMLElement 传的，但它没有单独的参考页，
 * 而 `json.SettingsJson` 把它标成 JSON——所以要断言。见 ScorePlayer 的实机验证。
 */
export function makeSettings(scrollElement: HTMLElement): json.SettingsJson {
  return {
    core: {
      // 由 @coderline/alphatab-vite 把 Bravura 字体拷到这里。
      fontDirectory: '/font/',
      // 长曲子分块渲染，别一次算完。
      enableLazyLoading: true,
    },
    player: {
      enablePlayer: true,
      // 光标跟随。
      enableCursor: true,
      // 鼠标在谱面上拖拽框选播放范围、点击定位——框选小节循环靠它，不用自己写。
      enableUserInteraction: true,
      // 由插件把 SONiVOX SoundFont 拷到这里（1.35 MB）。
      soundFont: '/soundfont/sonivox.sf2',
      scrollElement,
      scrollMode: ScrollMode.Continuous,
      bufferTimeInMilliseconds: 500,
    },
  } as unknown as json.SettingsJson
}
