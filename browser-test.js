
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({
        headless: false,
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    });

    const page = await browser.newPage();

    page.on('dialog', async dialog => {
        console.log('[!] XSS EXECUTED!');
        console.log('[!] Dialog message:', dialog.message());
        await dialog.dismiss();
    });

    await page.goto('http://localhost:3000');

    console.log('[+] Testing reflected XSS...');

    await page.goto(
        'http://localhost:3000/search?q=' +
        encodeURIComponent('<script>alert("XSS_TEST")</script>')
    );

    await page.waitForTimeout(2000);

    console.log('[+] Browser test completed.');

    await browser.close();
})();
