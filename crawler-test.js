
const crawlSite = require("./crawler");

async function main() {
    try {
        const pages = await crawlSite(
            process.argv[2],
            20
        );

        console.log("\n========== DISCOVERED URLS ==========");

        pages.forEach((url, index) => {
            console.log(`${index + 1}. ${url}`);
        });

    } catch (error) {
        console.error("Crawler error:", error.message);
    }
}

if (!process.argv[2]) {
    console.log("Usage: node crawler-test.js <URL>");
    process.exit(1);
}

main();
