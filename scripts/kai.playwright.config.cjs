const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({testDir:'.',testMatch:['kai.browser.spec.cjs','release.browser.spec.cjs'],timeout:30000,workers:1,use:{baseURL:'http://127.0.0.1:4173',headless:true},webServer:{command:'node kai-static-test-server.cjs',url:'http://127.0.0.1:4173',reuseExistingServer:false,timeout:15000}});
