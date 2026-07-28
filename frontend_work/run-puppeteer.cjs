const puppeteer = require('puppeteer');

(async () => {
  try {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    page.on('pageerror', err => console.log('PAGE ERROR:', err.toString()));
    
    await page.goto('http://localhost:5173/');
    await page.evaluate(() => {
      localStorage.setItem('user', JSON.stringify({ role: 'Admin', fullName: 'Prabin', id: 1 }));
      localStorage.setItem('token', 'fake');
    });
    
    await page.route('**/api/students*', async route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ studentNumber: 1, fullName: 'Test' }])
      });
    });

    await page.goto('http://localhost:5173/students');
    await page.waitForTimeout(3000);
    
    await browser.close();
  } catch(e) { console.error('PUPPETEER ERROR', e); }
})();
