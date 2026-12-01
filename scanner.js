
const axios = require("axios");
const cheerio = require("cheerio");
const crypto = require("crypto");
const analyzeResponse = require("./analyzer");

async function scan(target) {

    console.log("\n================================");
    console.log("       XSS SECURITY SCANNER");
    console.log("================================");

    const baseUrl = new URL(target);
if (
    baseUrl.hostname === "localhost" ||
    baseUrl.hostname.endsWith(".localhost") ||
    baseUrl.hostname === "127.0.0.1" ||
    baseUrl.hostname === "::1" ||
    baseUrl.hostname.startsWith("10.") ||
    baseUrl.hostname.startsWith("192.168.")
) {
    console.log("[-] Local and private network targets are blocked.");
    return;
}
   
// Validate target URL
if (!["http:", "https:"].includes(baseUrl.protocol)) {
    console.log("[-] Only HTTP and HTTPS URLs are allowed.");
    return;
}

if (baseUrl.username || baseUrl.password) {
    console.log("[-] URLs containing credentials are not allowed.");
    return;
}

console.log("[+] Target URL is valid.");
console.log("[+] Target:", baseUrl.origin);


    console.log("[+] Target:", target);

    try {
        const response = await axios.get(target, {
            timeout: 10000,
            maxRedirects: 0
        });

        const $ = cheerio.load(response.data);
        const forms = $("form");

        console.log(`[+] Forms found: ${forms.length}`);

        for (let i = 0; i < forms.length; i++) {

            const form = forms.eq(i);

            const action = new URL(
                form.attr("action") || target,
                target
            );

            if (action.origin !== baseUrl.origin) {
                console.log("[-] External form skipped:", action.href);
                continue;
            }

            const method = (
                form.attr("method") || "GET"
            ).toUpperCase();

            if (!["GET", "POST"].includes(method)) {
                console.log("[-] Unsupported method:", method);
                continue;
            }

            const inputs = [];

            form.find("input[name], textarea[name], select[name]")
                .each((_, el) => {

                    const name = $(el).attr("name");
                    const type = (
                        $(el).attr("type") || "text"
                    ).toLowerCase();

                    if (
                        name &&
                        !["submit", "button", "file", "password"]
                            .includes(type)
                    ) {
                        inputs.push(name);
                    }
                });

            console.log(`\n[FORM ${i + 1}]`);
            console.log("Action:", action.href);
            console.log("Method:", method);
            console.log("Inputs:", inputs.join(", "));

            for (const input of inputs) {

                const marker =
                    "XSS_TEST_" + crypto.randomBytes(8).toString("hex");

                const params = new URLSearchParams();

                for (const name of inputs) {
                    params.set(name, "");
                }

                params.set(input, marker);

                try {

                    let result;

                    if (method === "GET") {

                        const requestUrl = new URL(action.href);

                        for (const [key, value] of params) {
                            requestUrl.searchParams.set(key, value);
                        }

                        result = await axios.get(requestUrl.href, {
                            timeout: 10000,
                            maxRedirects: 0
                        });

                    } else {

                        result = await axios.post(
                            action.href,
                            params.toString(),
                            {
                                timeout: 10000,
                                maxRedirects: 0,
                                headers: {
                                    "Content-Type":
                                        "application/x-www-form-urlencoded"
                                }
                            }
                        );
                    }

                    console.log(`\n[TEST] Parameter: ${input}`);

                    const findings = analyzeResponse(
                        result.data,
                        marker
                    );

                    if (findings.length > 0) {

                        for (const finding of findings) {

                            console.log("[+] Marker reflected!");
                            console.log("Context:", finding.context);
                            console.log("Location:", finding.location);
                            console.log("Value:", finding.value);
                        }

                    } else {

                        console.log("[-] Marker not found in parsed HTML.");
                    }

                } catch (error) {

                    console.log(
                        "[-] Request failed:",
                        error.message
                    );
                }
            }
        }

        console.log("\n================================");
        console.log("       SCAN COMPLETED");
        console.log("================================");

    } catch (error) {

        console.log("[-] Scanner error:", error.message);
    }
}

const target = process.argv[2];

if (!target) {
    console.log("Usage: node scanner.js <localhost URL>");
    process.exit(1);
}

scan(target);
