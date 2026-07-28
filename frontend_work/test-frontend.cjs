const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', error => console.log('PAGE ERROR:', error.message));

  // Set local storage for fake login
  await page.goto('http://localhost:5173/');
  await page.evaluate(() => {
    localStorage.setItem('user', JSON.stringify({ id: 1, role: 'Admin', fullName: 'Prabin' }));
    localStorage.setItem('token', 'fake-token');
  });

  // Intercept API calls to backend
  await page.route('**/api/students*', async route => {
    // Just mock a small list of students
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          studentNumber: 1,
          fullName: 'Test Student',
          zone: null, // Let's see if this breaks
          studyProgram: null
        }
      ])
    });
  });

  await page.goto('http://localhost:5173/students');
  await page.waitForTimeout(3000);
  
  await browser.close();
})();
