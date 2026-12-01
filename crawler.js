
const { chromium } = require("playwright");
const dns = require("dns").promises;
const ipaddr = require("ipaddr.js");

const MAX_PAGES = 20;
const PAGE_DELAY = 1500;

const CHROME_PATH =
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

// بررسی عمومی بودن IP
async function isPublicHost(hostname) {
    try {
        const addresses = await dns.lookup(hostname, {
            all: true,
            verbatim: true
        });

        if (!addresses.length) return false;

        return addresses.every(({ address }) => {
            const parsed = ipaddr.process(address);
            return parsed.range() === "unicast";
        });

    } catch {
        return false;
    }
}

// اعتبارسنجی URL
async function isSafeUrl(url, allowedOrigin) {
    try {
        const parsed = new URL(url);

        if (!["http:", "https:"].includes(parsed.protocol)) {
            return false;
        }

        if (parsed.username || parsed.password) {
            return false;
        }

        if (parsed.origin !== allowedOrigin) {
            return false;
        }

        return await isPublicHost(parsed.hostname);

    } catch {
        return false;
    }
}

async function crawlSite(startUrl, maxPages = MAX_PAGES) {

    const baseUrl = new URL(startUrl);
    const allowedOrigin = baseUrl.origin;

    if (!await isSafeUrl(startUrl, allowedOrigin)) {
        throw new Error("Target is not a permitted public URL.");
    }

    const browser = await chromium.launch({
        headless: true,
        executablePath: CHROME_PATH
    });

    const context = await browser.newContext({
        userAgent: "XSS-Scanner-Learning-Tool/1.0"
    });

    const page = await context.newPage();

    const visited = new Set();
    const queue = [baseUrl.href];

    // محدود کردن درخواست‌های مرورگر به دامنه مجاز
    await page.route("**/*", async route => {
        const requestUrl = route.request().url();

        if (await isSafeUrl(requestUrl, allowedOrigin)) {
            await route.continue();
        } else {
            await route.abort();
        }
    });

    console.log("\n================================");
    console.log("          SITE CRAWLER");
    console.log("================================");

    try {
        while (queue.length > 0 && visited.size < maxPages) {

            const currentUrl = queue.shift();

            if (visited.has(currentUrl)) continue;

            if (!await isSafeUrl(currentUrl, allowedOrigin)) {
                console.log("[-] Unsafe URL skipped:", currentUrl);
                continue;
            }

            try {
                await page.goto(currentUrl, {
                    waitUntil: "networkidle",
                    timeout: 30000
                });

                const finalUrl = new URL(page.url());

                if (finalUrl.origin !== allowedOrigin) {
                    console.log("[-] Redirect outside scope blocked.");
                    continue;
                }

                visited.add(currentUrl);

                console.log(
                    `[+] Page ${visited.size}/${maxPages}: ${currentUrl}`
                );

                const links = await page.locator("a[href]").evaluateAll(
                    elements => elements.map(element => element.href)
                );
                console.log("[DEBUG] Links found:", links.length);
                console.log("[DEBUG] Sample links:", links.slice(0, 10));
                for (const href of links) {

                    try {
                        const link = new URL(href);

                        link.hash = "";

                        if (
                            link.origin === allowedOrigin &&
                            ["http:", "https:"].includes(link.protocol) &&
                            !visited.has(link.href) &&
                            !queue.includes(link.href) &&
                            visited.size + queue.length < maxPages
                        ) {
                            queue.push(link.href);
                        }

                    } catch {
                        // Ignore invalid links
                    }
                }

                await page.waitForTimeout(PAGE_DELAY);

            } catch (error) {
                console.log(
                    "[-] Page failed:",
                    currentUrl,
                    error.message
                );
            }
        }

        console.log("\n[+] Pages discovered:", visited.size);
        console.log("[+] Crawler completed.");

        return [...visited];

    } finally {
        await browser.close();
    }
}

module.exports = crawlSite;
