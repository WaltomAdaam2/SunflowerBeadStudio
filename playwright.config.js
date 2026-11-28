import {defineConfig} from '@playwright/test';
const port=Number(process.env.PW_PORT||4178);
const base='http://127.0.0.1:'+port+'/SunflowerBeadStudio/';
export default defineConfig({
  outputDir:'test-results/'+port,
  testDir:'./tests',testMatch:'**/*.spec.js',workers:2,timeout:90000,expect:{timeout:15000},
  use:{actionTimeout:15000,baseURL:base,browserName:process.env.PW_ENGINE||'chromium',
    channel:process.env.PW_CHANNEL||undefined,viewport:{width:1024,height:768},acceptDownloads:true},
  webServer:{command:'node tests/serve.js',url:base,reuseExistingServer:false}
});
