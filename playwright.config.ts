import {defineConfig} from '@playwright/test';
const local=process.env.CHROMIUM_PATH;
export default defineConfig({
  testDir:'tests/browser',
  webServer:{command:'node scripts/serve.mjs',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI},
  use:{baseURL:'http://127.0.0.1:4173'},
  projects:local?[{name:'chromium',use:{browserName:'chromium',launchOptions:{executablePath:local}}}]:[
    {name:'chromium',use:{browserName:'chromium'}},
    {name:'firefox',use:{browserName:'firefox'}},
    {name:'webkit',use:{browserName:'webkit'}}
  ]
});
