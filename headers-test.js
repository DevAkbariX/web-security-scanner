
const axios = require("axios");
const fs = require("fs");
const analyzeHeaders = require("./headers-analyzer");

async function main() {
    const target = process.argv[2];

    if (!target) {
        console.log("Usage: node headers-test.js <URL>");
        return;
    }

    try {
        const response = await axios.get(target, {
            timeout: 15000,
            maxRedirects: 0,
            validateStatus: () => true
        });

        console.log("[+] Final URL:", response.request.res.responseUrl);
        console.log("[+] HTTP Status:", response.status);

        const findings = analyzeHeaders(response.headers);

        console.log("\n================================");
        console.log("      SECURITY HEADERS REPORT");
        console.log("================================");

        for (const finding of findings) {
            console.log(`\n[${finding.status}] ${finding.name}`);
            console.log("Severity:", finding.severity);

            if (finding.description) {
                console.log("Description:", finding.description);
            }

            if (finding.value) {
                console.log("Value:", finding.value);
            }
        }
                const totalDeduction = findings.reduce(
            (total, finding) => total + (
                finding.status === "PASS"
                    ? 0
                    : finding.scoreImpact
            ),
            0
        );

        const score = Math.max(0, 100 - totalDeduction);

        const passCount = findings.filter(
            finding => finding.status === "PASS"
        ).length;

        const warningCount = findings.filter(
            finding => finding.status === "WARNING"
        ).length;

        const weakCount = findings.filter(
            finding => finding.status === "WEAK"
        ).length;

        let riskLevel;

        if (score >= 85) {
            riskLevel = "LOW";
        } else if (score >= 60) {
            riskLevel = "MEDIUM";
        } else {
            riskLevel = "HIGH";
        }

        console.log("\n================================");
        console.log("       SECURITY SUMMARY");
        console.log("================================");

        console.log("Security Score:", `${score}/100`);
        console.log("PASS:", passCount);
        console.log("WARNING:", warningCount);
        console.log("WEAK:", weakCount);
        console.log("Risk Level:", riskLevel);

                const report = {
            target,
            finalUrl: response.request.res.responseUrl,
            statusCode: response.status,
            scannedAt: new Date().toISOString(),
            securityScore: score,
            riskLevel,
            summary: {
                pass: passCount,
                warning: warningCount,
                weak: weakCount
            },
            findings
        };

        const reportsDirectory = "./reports";

        if (!fs.existsSync(reportsDirectory)) {
            fs.mkdirSync(reportsDirectory);
        }

        const fileName = `scan-${Date.now()}.json`;
        const filePath = `${reportsDirectory}/${fileName}`;

        fs.writeFileSync(
            filePath,
            JSON.stringify(report, null, 4),
            "utf8"
        );

        console.log("\n[+] Report saved:", filePath);
    } catch (error) {
        console.log("[-] Request failed:", error.message);
    }
}

main();
