import {Config} from '@remotion/cli/config';
import {browser,concurrency} from './studio/core/settings.mjs';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setConcurrency(concurrency());
const executable=browser(process.env,{optional:true});
if(executable) Config.setBrowserExecutable(executable);
Config.setChromiumOpenGlRenderer('angle');
