import type {ForestSpec, CastSpec} from './ForestShot';

const cap = (text: string, size = 66): ForestSpec['caption'] => ({text, x: 96, y: 128, size, width: 1300});

const cast = (
  id: CastSpec['id'],
  x: number,
  y: number,
  h: number,
  enter?: CastSpec['enter'],
  exit?: CastSpec['exit'],
): CastSpec => ({id, x, y, h, enter, exit});

export const forestSpecs: Record<string, ForestSpec> = {
  // 1. 微距特写：罐在右，长辈在左，画面大量留白
  hook: {
    bg: 'hook',
    cast: [cast('elder', 300, 470, 500, 'left')],
    caption: cap('不是库存'),
    stage: {from: 1, to: 1.06, panY: [0, -14], fade: true},
  },
  // 2. 俯视环形：罐在中心，两个身影在两侧
  rule: {
    bg: 'rule',
    cast: [cast('worker', 190, 460, 430, 'left'), cast('elder', 1420, 470, 420, 'right')],
    caption: cap('现金流，不是存货', 60),
    stage: {panX: [0, -52], from: 1.01, to: 1.05, fade: true},
  },
  // 3. 剖面罐：不叠角色，让剖面自己说话
  payg: {
    bg: 'payg',
    cast: [],
    caption: cap('现收现付'),
    stage: {from: 1.05, to: 1, panX: [18, -18], fade: true},
  },
  // 4. 账本特写：小熊在右侧虚化位
  illusion: {
    bg: 'illusion',
    cast: [cast('cub', 1400, 520, 440, 'right')],
    caption: cap('记录不是库存', 62),
    stage: {panX: [34, -34], panY: [10, -10], fade: true},
  },
  // 5. 俯视天平：长辈作观察者站画面外缘
  ratio: {
    bg: 'ratio',
    cast: [cast('elder', 120, 560, 420, 'left')],
    caption: cap('四个变两个'),
    stage: {from: 1.06, to: 1, panX: [0, 26], fade: true},
  },
  // 6. 强透视小路：场景内已画背影，不叠立绘
  leave: {
    bg: 'leave',
    cast: [],
    caption: {text: '入口变窄', x: 180, y: 232, size: 66, width: 1100},
    stage: {panX: [0, -64], panY: [0, -18], fade: true},
  },
  // 7. 柜台特写：老板在左，场景内已画账本与两股蜜流
  boss: {
    bg: 'boss',
    cast: [cast('boss', 180, 460, 500, 'left')],
    caption: cap('单位那一勺'),
    stage: {panX: [24, -24], from: 1, to: 1.045, fade: true},
  },
  // 8. 时间轴：场景内已画两侧身影
  child: {
    bg: 'child',
    cast: [],
    caption: cap('中间的空档'),
    stage: {from: 1, to: 1.055, panY: [-10, 16], fade: true},
  },
  // 9. 三岔路：纯俯视
  three: {
    bg: 'three',
    cast: [],
    caption: cap('多交，少领，晚领', 58),
    stage: {panX: [0, -40], panY: [0, -12], fade: true},
  },
  // 10. 货架静物：老板站画面一侧
  fiscal: {
    bg: 'fiscal',
    cast: [cast('boss', 150, 470, 480, 'left')],
    caption: cap('拿别的钱补'),
    stage: {panX: [20, -20], from: 1.03, to: 1, fade: true},
  },
  // 11. 逆光劳作：场景内已画工人，不叠立绘
  output: {
    bg: 'output',
    cast: [],
    caption: cap('产出要抬高'),
    stage: {from: 1, to: 1.06, panX: [-14, 14], fade: true},
  },
  // 12. 极简对比：大小罐，无人
  small: {
    bg: 'small',
    cast: [],
    caption: cap('大罐只保一勺', 62),
    stage: {panX: [0, -30], panY: [0, -10], fade: true},
  },
  // 13. 黄昏空镜：场景内已画小孩与长影
  ask: {
    bg: 'ask',
    cast: [],
    caption: cap('还剩多少人'),
    stage: {from: 1.07, to: 1, panY: [-12, 10], fade: true},
  },
};

export const sceneOf = (id: string): string => forestSpecs[id]?.bg ?? 'hook';
