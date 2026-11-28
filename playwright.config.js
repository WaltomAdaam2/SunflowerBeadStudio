import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'**/*.spec.js',workers:2,timeout:60000,
  use:{actionTimeout:7000,baseURL:'http://127.0.0.1:4178/SunflowerBeadStudio/',browserName:process.env.PW_ENGINE||'chromium',
    channel:process.env.PW_CHANNEL||undefined,viewport:{width:1024,height:768},acceptDownloads:true},
  webServer:{command:'node tests/serve.js',url:'http://127.0.0.1:4178/SunflowerBeadStudio/',reuseExistingServer:false}
});


