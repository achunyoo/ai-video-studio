// Remotion 入口：注册 Root.tsx 里的全部 Composition，供 remotion studio / CLI 渲染时发现。
import {registerRoot} from 'remotion';
import {RemotionRoot} from './Root';

registerRoot(RemotionRoot);
