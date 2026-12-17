import test from 'node:test';
import assert from 'node:assert/strict';
import {cacheName,ttsConfig,ttsCacheConfig,fetchWithTimeout,normalizeRate} from './tts.mjs';

test('cache key is stable and does not require credentials',()=>{
 const voice={prompt:'自然清晰',rate:1};
 assert.equal(cacheName('测试',voice,{}),cacheName('测试',voice,{DASHSCOPE_API_KEY:'test',QWEN_TTS_WORKSPACE_ID:'test'}));
 assert.notEqual(cacheName('测试',voice,{}),cacheName('测试',{...voice,prompt:'另一种声音'},{}));
 assert.throws(()=>ttsConfig({}),/首次合成/);assert.throws(()=>ttsCacheConfig({QWEN_TTS_FORMAT:'pcm'}),/PCM/);assert.throws(()=>normalizeRate(NaN),/finite/);
});
test('network timeout covers reading the response body',async()=>{
 const fetcher=async(url,{signal})=>({text:()=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('body aborted')),{once:true}))});
 await assert.rejects(fetchWithTimeout('https://test.invalid',{},10,res=>res.text(),fetcher),/body aborted/);
});
