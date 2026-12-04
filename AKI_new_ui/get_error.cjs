const puppeteer = require('/Users/shuvosinghpartho/Downloads/AKI_ADVANCE/AKI_new_ui/node_modules/puppeteer');
(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('LOG:', msg.text()));
  page.on('pageerror', err => console.log('ERROR:', err.toString()));
  
  await page.goto('http://localhost:5173/cleaning');
  await new Promise(r => setTimeout(r, 2000));
  await browser.close();
})();
