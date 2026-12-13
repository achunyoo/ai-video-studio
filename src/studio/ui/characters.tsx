import React from 'react';

type Pose = 'point' | 'hold' | 'wave';
type Mood = 'shock' | 'happy' | 'neutral';
type Motion = {frame: number; talk?: boolean; pose?: Pose};
type BearProps = Motion & {kind: 'cub' | 'elder'; mood?: Mood};

const ink = '#362423';
const line = {
  stroke: ink,
  strokeWidth: 6,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

const bearFur = {
  cub: {main: '#e8a344', shade: '#b9712b', light: '#ffc971', ear: '#c77b51'},
  elder: {main: '#b9553a', shade: '#8e372c', light: '#db7751', ear: '#9a4f46'},
};

function blinkScale(frame: number, offset: number) {
  const phase = (frame + offset) % 91;
  return phase < 7 ? Math.max(0.075, 1 - Math.sin(Math.PI * phase / 7)) : 1;
}

function Eye({x, y, wide, blink, pupilX = 3}: {
  x: number; y: number; wide?: boolean; blink: number; pupilX?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(1 ${blink})`}>
      <ellipse rx={wide ? 26 : 23} ry={wide ? 35 : 30} fill="#fff9e7" stroke={ink} strokeWidth="4.5"/>
      <ellipse cx={pupilX} cy="5" rx="14" ry="21" fill="#653e2f"/>
      <ellipse cx={pupilX + 1} cy="6" rx="9" ry="15" fill="#292123"/>
      <circle cx={pupilX - 3} cy="-3" r="4.5" fill="#fff8e5"/>
    </g>
  );
}

function Mouth({x, y, frame, talk, mood = 'neutral', width}: {
  x: number; y: number; frame: number; talk?: boolean; mood?: Mood; width: number;
}) {
  const syllable = Math.abs(Math.sin(frame * .68) * Math.sin(frame * .23 + 1.4));
  const open = talk ? 3 + 22 * syllable : mood === 'shock' ? 13 : mood === 'happy' ? 8 : 0;
  const half = mood === 'shock' ? width * .37 : width / 2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${-half} -4 Q 0 ${open ? 5 : 11} ${half} -4 Q ${half * .62} ${open * 2 + 3} 0 ${open + 3} Q ${-half * .62} ${open * 2 + 3} ${-half} -4Z`}
        fill={open ? '#482328' : 'none'} stroke={ink} strokeWidth="3.5" strokeLinejoin="round"/>
      {open > 5 && <path d={`M${-half + 5} -1 Q0 6 ${half - 5} -1 Q0 12 ${-half + 5} -1Z`} fill="#fff4d8"/>}
      {open > 11 && <ellipse cy={open + 1} rx={Math.min(13, half / 2)} ry="4" fill="#de746a"/>}
    </g>
  );
}

function BearArm({side, frame, pose, fur}: {side: 'left' | 'right'; frame: number; pose?: Pose; fur: typeof bearFur.cub}) {
  const flip = side === 'left';
  const active = side === 'right';
  const lift = pose === 'wave' && active ? Math.sin(frame / 3.1) * 9 : 0;
  const arm = pose === 'hold'
    ? 'M211 258 C233 260 248 291 240 321 C231 347 205 353 184 344 C163 335 169 315 191 315 L209 316 Q209 300 200 289'
    : pose === 'point' && active
      ? 'M211 257 C235 258 245 280 258 294 L274 287 Q293 280 298 289 Q300 298 276 308 Q255 329 233 315 Q219 307 204 288'
      : pose === 'wave' && active
        ? 'M211 259 Q242 272 251 233 L249 215 Q251 196 262 204 L267 217 Q269 198 279 201 Q287 205 282 220 Q295 210 297 221 Q294 240 279 247 C277 293 249 319 212 298'
        : 'M211 256 C244 266 255 303 250 340 C247 360 231 373 214 366 C201 362 204 341 206 319 Q210 302 198 287';
  return (
    <g transform={flip ? 'translate(300 0) scale(-1 1)' : undefined}>
      <path d={arm} fill={fur.main} {...line} transform={`rotate(${lift} 222 280)`}/>
      {pose === 'hold'
        ? <path d="M185 324 Q180 329 182 334 M196 322 Q190 329 192 338" stroke={fur.shade} strokeWidth="3" fill="none" strokeLinecap="round"/>
        : (pose === undefined || flip) && <path d="M217 353 Q216 359 219 362 M231 350 Q230 357 232 360" stroke={fur.shade} strokeWidth="3" fill="none" strokeLinecap="round"/>}
    </g>
  );
}

export const Bear: React.FC<BearProps> = ({kind, frame, talk, mood = 'neutral', pose}) => {
  const fur = bearFur[kind];
  const cub = kind === 'cub';
  const surprise = mood === 'shock';
  const bob = Math.sin(frame / 7) * 1.6 - (talk ? Math.abs(Math.sin(frame / 4)) * 2 : 0);
  const blink = blinkScale(frame, cub ? 46 : 28);
  const brow = surprise ? -11 : 0;
  return (
    <g>
      <path d="M87 402 Q72 424 53 441 Q44 452 50 467 Q57 477 91 477 H125 Q139 473 137 454 L138 409Z" fill={fur.shade} {...line}/>
      <path d="M211 402 Q230 426 243 440 Q256 454 249 467 Q242 477 207 477 H175 Q159 473 161 453 L161 409Z" fill={fur.shade} {...line}/>
      <path d="M64 463 Q62 454 70 450 M79 465 Q77 456 85 452 M222 464 Q224 456 217 452 M237 464 Q239 456 232 452" fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round"/>
      <path d={cub
        ? 'M111 223 Q78 237 65 280 Q47 339 71 391 Q86 441 148 445 Q208 446 231 393 Q254 320 226 265 Q211 227 184 223Z'
        : 'M112 211 Q68 218 50 263 Q30 331 64 392 Q85 442 150 445 Q221 448 244 394 Q272 334 251 272 Q233 224 186 212Z'}
        fill={fur.main} {...line}/>
      <path d="M87 315 C100 277 128 265 150 270 C200 267 225 308 218 362 C211 412 187 431 149 431 C106 431 82 404 77 367 Q72 340 87 315Z" fill="#ffedbd" stroke={fur.shade} strokeWidth="4"/>
      <path d="M89 366 Q103 423 154 421 Q194 421 210 388 Q203 427 153 430 Q109 433 89 397Z" fill="#edcd94"/>
      <BearArm side="left" frame={frame} pose={pose} fur={fur}/>
      <BearArm side="right" frame={frame} pose={pose} fur={fur}/>
      <g transform={`translate(0 ${bob}) rotate(${talk ? Math.sin(frame / 13) * 1.4 : 0} 149 220)`}>
        <ellipse cx={cub ? 55 : 62} cy="73" rx={cub ? 40 : 33} ry={cub ? 43 : 35} fill={fur.main} {...line}/>
        <ellipse cx={cub ? 245 : 239} cy="73" rx={cub ? 40 : 33} ry={cub ? 43 : 35} fill={fur.main} {...line}/>
        <ellipse cx={cub ? 54 : 61} cy="76" rx={cub ? 25 : 21} ry={cub ? 28 : 22} fill={fur.ear}/>
        <ellipse cx={cub ? 246 : 240} cy="76" rx={cub ? 25 : 21} ry={cub ? 28 : 22} fill={fur.ear}/>
        <path d={cub
          ? 'M36 144 C37 89 77 54 124 48 Q113 34 122 24 Q138 41 153 43 Q159 30 172 25 Q168 37 179 49 C234 55 266 92 267 147 Q285 173 272 206 C255 247 206 261 149 261 C91 261 44 244 29 206 Q19 177 36 144Z'
          : 'M37 142 C37 88 83 48 123 46 Q111 38 119 28 Q142 43 158 41 Q178 29 192 35 L187 46 C232 53 264 91 264 144 Q280 173 264 209 C243 247 203 254 147 255 C91 255 46 242 31 205 Q21 177 37 142Z'}
          fill={fur.main} {...line}/>
        <path d="M47 133 C68 76 104 60 132 59 Q79 69 63 124Z" fill={fur.light} opacity=".65"/>
        <path d="M28 180 Q44 236 109 247 Q163 262 225 239 Q174 258 149 258 Q67 259 37 218Z" fill={fur.shade} opacity=".55"/>
        <g transform={`translate(0 ${brow})`} fill={fur.shade} stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
          <path d={cub ? 'M81 110 Q91 84 123 99 Q105 96 81 110Z' : 'M77 105 Q103 88 126 99 L124 110 Q103 101 77 111Z'}/>
          <path d={cub ? 'M220 110 Q207 84 177 99 Q198 96 220 110Z' : 'M224 105 Q198 88 174 99 L176 110 Q198 101 224 111Z'}/>
        </g>
        <Eye x={113} y={139} wide={cub || surprise} blink={blink} pupilX={7}/>
        <Eye x={188} y={139} wide={cub || surprise} blink={blink} pupilX={-3}/>
        <path d="M64 197 C66 166 115 157 148 170 C178 158 231 163 237 194 C245 220 219 246 151 246 C92 246 55 228 64 197Z" fill="#ffedbd" stroke={fur.shade} strokeWidth="4"/>
        <path d="M66 188 Q74 180 88 177 M235 188 Q227 181 215 179" fill="none" stroke="#f2cc96" strokeWidth="4" strokeLinecap="round"/>
        <Mouth x={150} y={218} frame={frame} talk={talk} mood={mood} width={cub ? 58 : 53}/>
        <path d="M150 195 V212" stroke={ink} strokeWidth="4" strokeLinecap="round"/>
        <path d="M116 176 C122 164 176 163 185 174 C192 185 176 204 151 204 C130 204 110 187 116 176Z" fill="#49302c" {...line}/>
        <path d="M126 176 Q146 167 166 174" fill="none" stroke="#a67555" strokeWidth="4" strokeLinecap="round"/>
        <g fill={fur.shade} opacity=".65">
          <circle cx="92" cy="202" r="2.6"/><circle cx="101" cy="208" r="2"/><circle cx="84" cy="210" r="2"/>
          <circle cx="207" cy="201" r="2.6"/><circle cx="198" cy="208" r="2"/><circle cx="215" cy="209" r="2"/>
        </g>
      </g>
    </g>
  );
};

const skin = '#eab27c';
const blue = '#526884';

function WorkerArm({frame, pose}: {frame: number; pose?: Pose}) {
  if (pose === 'point') {
    return (
      <g>
        <path d="M201 245 Q225 246 237 270 L257 266 L266 289 Q242 304 224 295 L199 278Z" fill={blue} {...line}/>
        <path d="M253 266 L263 262 Q274 253 290 254 Q300 254 297 261 Q293 267 280 271 Q296 269 298 275 Q295 291 264 291Z" fill={skin} {...line}/>
        <path d="M278 272 L273 278" stroke="#9c644a" strokeWidth="3" strokeLinecap="round"/>
      </g>
    );
  }
  if (pose === 'wave') {
    return (
      <g transform={`rotate(${Math.sin(frame / 3) * 8} 217 274)`}>
        <path d="M204 247 Q227 255 239 264 Q253 247 252 229 L273 231 Q280 267 250 290 Q232 305 204 281Z" fill={blue} {...line}/>
        <path d="M253 229 Q243 213 248 207 Q253 201 260 211 L262 190 Q267 184 270 194 L270 208 Q273 191 278 193 Q283 197 278 213 Q284 200 290 204 Q294 208 283 223 Q281 231 272 235Z" fill={skin} {...line}/>
      </g>
    );
  }
  if (pose === 'hold') {
    return (
      <g>
        <path d="M206 247 Q232 263 240 305 Q243 324 214 337 L205 314 L214 300 L192 279Z" fill={blue} {...line}/>
        <path d="M209 311 Q193 305 182 315 Q171 330 185 338 Q202 343 218 330Z" fill={skin} {...line}/>
        <path d="M198 317 Q189 321 188 327 M205 320 Q196 323 196 330" fill="none" stroke="#a97455" strokeWidth="3" strokeLinecap="round"/>
      </g>
    );
  }
  return (
    <g>
      <path d="M207 242 Q230 246 237 274 L245 322 L216 328 L202 279Z" fill={blue} {...line}/>
      <path d="M217 321 Q239 319 245 328 Q253 348 239 358 Q230 359 227 347 Q228 361 220 358 Q213 351 213 337Z" fill={skin} {...line}/>
    </g>
  );
}

export const Worker: React.FC<Motion> = ({frame, talk, pose}) => {
  const bob = Math.sin(frame / 9) * 1.9 - (talk ? Math.abs(Math.sin(frame / 4)) : 0);
  const blink = blinkScale(frame, 35);
  return (
    <g>
      <path d="M84 342 Q67 362 62 407 L77 448 H131 L139 396 Q151 381 158 396 L168 448 H223 L232 411 Q226 368 215 341Z" fill="#4c5045" {...line}/>
      <path d="M93 407 L120 405 L112 443 H86Z M185 406 L211 407 L218 441 H193Z" fill="#6c6c50"/>
      <path d="M78 438 Q71 447 50 453 Q39 459 44 473 Q72 481 133 475 L135 442Z M167 443 L169 476 Q229 482 256 473 Q261 460 247 453 L222 439Z" fill="#3a2e28" {...line}/>
      <path d="M53 469 Q80 472 122 469 M179 469 Q218 473 247 469" fill="none" stroke="#876247" strokeWidth="4" strokeLinecap="round"/>
      <path d="M97 242 Q75 245 66 269 L57 320 L85 328 L104 283Z" fill={blue} {...line}/>
      <path d="M58 317 Q42 329 48 348 Q50 358 59 356 Q63 354 63 346 Q62 361 71 360 Q83 352 86 325Z" fill={skin} {...line}/>
      <path d="M128 213 H170 L178 242 L151 264 L122 246Z" fill="#c98c61" {...line}/>
      <path d="M118 227 L149 246 L173 226 Q200 227 215 246 L213 290 L222 349 Q192 369 151 361 Q113 369 78 350 L89 293 L85 248 Q98 234 118 227Z" fill="#6d4b81" {...line}/>
      <path d="M116 229 L125 251 L150 267 L172 249 L180 229 L161 236 L150 250 L136 236Z" fill="#e0ba86" stroke={ink} strokeWidth="3.4" strokeLinejoin="round"/>
      <path d="M152 263 V360 M96 308 L128 311 L126 337 Q110 341 96 332Z M172 310 L205 305 L206 332 Q187 344 174 335Z" fill="#533761" stroke="#3e2c42" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M100 310 L127 313 M176 313 L202 309" stroke="#a481aa" strokeWidth="3" strokeLinecap="round"/>
      <path d="M96 280 Q105 261 105 248 M200 278 Q191 260 192 246" fill="none" stroke="#9d78a5" strokeWidth="3" strokeLinecap="round"/>
      <path d="M164 276 H185 V288 H164Z" fill="#e7ae55" stroke={ink} strokeWidth="2.5"/>
      <WorkerArm frame={frame} pose={pose}/>
      <g transform={`translate(0 ${bob}) rotate(${Math.sin(frame / 15) * (talk ? 1.7 : .7)} 150 214)`}>
        <path d="M77 137 C55 130 53 150 63 169 Q69 180 82 175 L92 148Z M218 137 C239 130 245 150 233 169 Q226 181 214 175 L208 148Z" fill="#d99568" {...line}/>
        <path d="M75 148 Q64 143 67 155 M221 148 Q234 143 232 155" fill="none" stroke="#aa6d50" strokeWidth="4" strokeLinecap="round"/>
        <path d="M81 104 C94 82 117 75 150 76 C189 76 212 91 219 114 Q228 140 213 175 Q208 194 194 204 Q182 229 150 233 Q117 231 104 207 Q84 193 79 168 Q73 129 81 104Z" fill={skin} {...line}/>
        <path d="M84 149 Q85 178 106 197 Q118 220 146 229 Q119 227 103 207 Q84 187 79 164Z" fill="#d8976e"/>
        <path d="M84 117 Q85 135 99 150 L96 116Z M214 117 Q212 135 201 149 L205 116Z" fill="#503628"/>
        <g transform={`translate(0 ${talk ? Math.sin(frame / 9) * 2 : 0})`} fill="#4f3027">
          <path d="M94 133 Q107 113 131 125 L131 133 Q110 123 94 138Z"/>
          <path d="M204 133 Q190 112 167 124 L167 132 Q190 123 204 139Z"/>
        </g>
        <g transform="translate(36 28) scale(.76)">
          <Eye x={109} y={158} blink={blink} pupilX={6}/>
          <Eye x={191} y={158} blink={blink} pupilX={-3}/>
        </g>
        <path d="M145 148 Q133 160 131 171 Q133 183 151 182 Q166 181 168 170 Q163 160 155 155" fill="#e8a076" stroke="#9a6249" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M112 193 Q133 179 147 188 Q155 182 177 191 L187 199 Q168 200 150 195 Q129 201 112 196Z" fill="#593c2c"/>
        <Mouth x={150} y={207} frame={frame} talk={talk} width={46}/>
        <path d="M73 105 Q67 57 96 36 Q111 24 129 21 L136 11 L161 11 L171 22 Q210 25 226 61 Q233 77 227 104Z" fill="#f2a43c" {...line}/>
        <path d="M89 91 Q85 53 122 38 Q113 58 116 89 M174 29 Q208 46 212 87" fill="none" stroke="#ffcf69" strokeWidth="7" strokeLinecap="round"/>
        <path d="M137 19 V86 M165 20 L169 85" fill="none" stroke="#ce722d" strokeWidth="4.5" strokeLinecap="round"/>
        <path d="M74 95 Q102 88 145 88 Q195 86 226 94 L246 102 Q254 108 244 116 Q215 128 150 120 Q94 126 57 116 Q47 109 58 102Z" fill="#de812a" {...line}/>
        <path d="M68 105 Q134 94 220 105" fill="none" stroke="#ffc969" strokeWidth="4" strokeLinecap="round"/>
      </g>
    </g>
  );
};
