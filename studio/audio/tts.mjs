// 百炼音频生成 TTS（qwen-audio-3.1-tts-next）
// 取代原 Edge TTS：文本提示词驱动、可描述音色/情绪、返回音频 URL 后下载落盘。
// 配置来源：优先读进程环境变量，未设置时自动加载项目根的 .env（见 .env.example）。
// 密钥不写进代码本体：
//   DASHSCOPE_API_KEY        必需，地域对应的 API Key
//   QWEN_TTS_WORKSPACE_ID    必需，业务空间 ID（拼在域名里）
//   QWEN_TTS_MODEL           可选，默认 qwen-audio-3.1-tts-next
//   QWEN_TTS_REGION          可选，默认 cn-beijing（新加坡为 ap-southeast-1）
//   QWEN_TTS_FORMAT          可选，默认 wav（wav/mp3/pcm）
//   QWEN_TTS_SAMPLE_RATE     可选，默认 24000
//   QWEN_TTS_CHANNELS        可选，默认 1
//   QWEN_TTS_TIMEOUT_MS      可选，默认 300000
//   QWEN_TTS_RETRIES         可选，默认 3
//   QWEN_TTS_DEBUG           可选，1 时打印请求与响应要点（不打印密钥）

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {hash} from '../core/project.mjs';

const selfDir = path.dirname(fileURLToPath(import.meta.url));
const ENV = process.env;

// 自动加载项目根 .env：进程里已有的变量优先，.env 只补空缺。
// 简单 KEY=VALUE 解析，支持 # 注释与可选引号，不引入第三方依赖。
let envLoaded = false;
function loadEnvFile() {
  if (envLoaded) return;
  envLoaded = true;
  const file = path.resolve(selfDir, '..', '..', '.env');
  if (!fs.existsSync(file)) return;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (key && ENV[key] === undefined) ENV[key] = value;
  }
}
loadEnvFile();

export const ENGINE = 'qwen-audio-3.1-v1';

const REGION_HOST = {
  'cn-beijing': 'cn-beijing.maas.aliyuncs.com',
  'ap-southeast-1': 'ap-southeast-1.maas.aliyuncs.com',
};

const retries = () => {
  const n = Number(ENV.QWEN_TTS_RETRIES);
  return Number.isInteger(n) && n >= 0 && n <= 10 ? n : 3;
};
const timeoutMs = () => {
  const n = Number(ENV.QWEN_TTS_TIMEOUT_MS);
  return Number.isFinite(n) && n >= 1000 ? n : 300000;
};
const debug = () => ENV.QWEN_TTS_DEBUG === '1';

export function ttsConfig() {
  const apiKey = ENV.DASHSCOPE_API_KEY;
  const workspaceId = ENV.QWEN_TTS_WORKSPACE_ID;
  const missing = [];
  if (!apiKey) missing.push('DASHSCOPE_API_KEY');
  if (!workspaceId) missing.push('QWEN_TTS_WORKSPACE_ID');
  if (missing.length) {
    throw new Error('缺少环境变量: ' + missing.join(', ') + '（见 studio/audio/tts.mjs 顶部说明）');
  }
  const region = ENV.QWEN_TTS_REGION || 'cn-beijing';
  const host = REGION_HOST[region];
  if (!host) throw new Error('未知 QWEN_TTS_REGION: ' + region);
  const format = ENV.QWEN_TTS_FORMAT || 'wav';
  if (!['wav', 'mp3', 'pcm'].includes(format)) throw new Error('不支持的输出格式: ' + format);
  return {
    apiKey,
    endpoint: `https://${workspaceId}.${host}/api/v1/services/audio/tts/SpeechSynthesizer`,
    model: ENV.QWEN_TTS_MODEL || 'qwen-audio-3.1-tts-next',
    format,
    sampleRate: Number(ENV.QWEN_TTS_SAMPLE_RATE) || 24000,
    channels: Number(ENV.QWEN_TTS_CHANNELS) || 1,
  };
}

// Edge 的 rate 形如 "+4%" / "-5%"；新接口用 0.5~2.0 的浮点倍率。
export function normalizeRate(value) {
  if (value === undefined || value === null || value === '') return 1;
  if (typeof value === 'number') {
    return Math.min(2, Math.max(0.5, value));
  }
  const m = String(value).trim().match(/^([+-]?)(\d+(?:\.\d+)?)\s*%$/);
  if (m) {
    const signed = (m[1] === '-' ? -1 : 1) * Number(m[2]);
    return Math.min(2, Math.max(0.5, 1 + signed / 100));
  }
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(2, Math.max(0.5, n)) : 1;
}

// 把 voice 配置映射成新接口的风格提示词。
// 优先用 voice.prompt；否则按旧 Edge voice.name 推断。pitch 在新接口无对应参数，忽略。
const VOICE_STYLE = [
  [/xiaoxiao|xiaoyi|xiaoshuang|xiaohan|xiaomeng|female|woman/i, '一位女性用清晰自然的语气说'],
  [/yunyang|yunxi|yunjian|male|man/i, '一位男性用沉稳清晰的语气说'],
  [/lili|liaoning|dialect|fangyan/i, '一位带地方口音的播报员说'],
];
export function voicePrompt(voice) {
  if (voice && typeof voice.prompt === 'string' && voice.prompt.trim()) {
    const s = voice.prompt.trim();
    return /说$|道$|讲$/.test(s) ? s : s + '，说';
  }
  const name = (voice && voice.name) || '';
  for (const [re, style] of VOICE_STYLE) if (re.test(name)) return style;
  return '一位普通话清晰自然的人说';
}

export function buildTextPrompt(text, voice) {
  return `${voicePrompt(voice)}：“${text}”`;
}

export function cacheName(text, voice) {
  const cfg = ttsConfig();
  return hash({ text, voice, engine: ENGINE, model: cfg.model, format: cfg.format, sampleRate: cfg.sampleRate, channels: cfg.channels }) + '.' + cfg.format;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithTimeout(url, options, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function requestAudio(cfg, textPrompt, rate) {
  const body = {
    model: cfg.model,
    input: {
      text_prompt: textPrompt,
      format: cfg.format,
      sample_rate: cfg.sampleRate,
      channels: cfg.channels,
      rate,
      seed: 42,
    },
  };
  if (debug()) console.error('[qwen-tts] POST', cfg.endpoint, 'model=' + cfg.model, 'chars=' + textPrompt.length);

  let lastErr;
  for (let attempt = 1; attempt <= retries() + 1; attempt += 1) {
    try {
      const res = await fetchWithTimeout(cfg.endpoint, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + cfg.apiKey,
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(body),
      }, timeoutMs());

      const raw = await res.text();
      let data;
      try { data = JSON.parse(raw); } catch { data = null; }

      if (!res.ok) {
        const code = data && data.code ? data.code : 'HTTP_' + res.status;
        const msg = data && data.message ? data.message : raw.slice(0, 200);
        const err = new Error(`百炼 TTS ${res.status} ${code}: ${msg}`);
        // 参数/鉴权/权限错误重试无意义，立即抛出
        if (res.status === 400 || res.status === 401 || res.status === 403 || res.status === 404) throw err;
        lastErr = err;
      } else {
        if (!data || !data.output || !data.output.audio || !data.output.audio.url) {
          const err = new Error('百炼 TTS 响应缺少 output.audio.url: ' + raw.slice(0, 300));
          lastErr = err;
        } else {
          return data.output.audio.url;
        }
      }
    } catch (e) {
      if (e.message && /百炼 TTS (400|401|403|404)/.test(e.message)) throw e;
      lastErr = e;
    }
    if (attempt <= retries()) {
      const wait = 800 * attempt;
      if (debug()) console.error('[qwen-tts] retry ' + attempt + ' after ' + wait + 'ms: ' + (lastErr && lastErr.message));
      await sleep(wait);
    }
  }
  throw lastErr || new Error('百炼 TTS 请求失败');
}

async function downloadAudio(url, file) {
  const res = await fetchWithTimeout(url, {}, 60000);
  if (!res.ok) throw new Error('下载音频失败 HTTP ' + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 600) throw new Error('音频文件过小: ' + buf.length + ' bytes');
  const tmp = file + '.part';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, file);
  return buf.length;
}

// 合成单段到指定文件；带重试、原子落盘。
export async function synthesize(text, voice, file) {
  const cfg = ttsConfig();
  const rate = normalizeRate(voice && voice.rate);
  const prompt = buildTextPrompt(text, voice);
  const url = await requestAudio(cfg, prompt, rate);
  const size = await downloadAudio(url, file);
  if (debug()) console.error('[qwen-tts] saved', file, size + 'B');
  return { file, size, rate, prompt };
}

// 自检：检查配置并发一段最短语音，产物写到 --out 指定位置（默认临时目录）。
export async function selfCheck(outFile) {
  const cfg = ttsConfig();
  const target = outFile || path.join(selfDir, 'output', 'tts-selfcheck.' + cfg.format);
  const voice = { name: 'zh-CN-XiaoxiaoNeural', prompt: '一位女性用清晰自然的语气说', rate: 1 };
  const result = await synthesize('你好，这是语音合成自检。', voice, target);
  return { endpoint: cfg.endpoint, model: cfg.model, ...result };
}

// 作为脚本直接运行时提供 --check
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const outArg = args.find((a) => a.startsWith('--out='));
  selfCheck(outArg ? outArg.slice(6) : undefined)
    .then((r) => {
      console.log('自检通过');
      console.log('  端点: ' + r.endpoint);
      console.log('  模型: ' + r.model);
      console.log('  产物: ' + r.file + ' (' + r.size + ' bytes)');
      process.exit(0);
    })
    .catch((e) => {
      console.error('自检失败: ' + e.message);
      process.exit(1);
    });
}
