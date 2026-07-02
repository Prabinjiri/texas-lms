const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE ${msg.type().toUpperCase()}] ${msg.text()}`);
  });
  
  page.on('pageerror', err => {
    console.log(`[BROWSER PAGE ERROR] ${err.stack}`);
  });

  try {
    console.log("Navigating to login...");
    await page.goto('http://localhost:5173/');
    await page.fill('input[placeholder*="Username"]', 'admin');
    await page.fill('input[placeholder*="Password"]', 'prabin88184');
    
    console.log("Clicking Sign In...");
    await Promise.all([
      page.waitForNavigation({ url: '**/dashboard', timeout: 5000 }),
      page.click('button[type="submit"]')
    ]);
    
    console.log("Logged in successfully, waiting at /dashboard...");
    await page.waitForTimeout(3000);
  } catch (error) {
    console.error("Test execution failed:", error);
  } finally {
    await browser.close();
  }
})();
