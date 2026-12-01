
const dns = require("dns").promises;
const ipaddr = require("ipaddr.js");
const express = require("express");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const { promisify } = require("util");

const execFileAsync = promisify(execFile);
const app = express();
const PORT = 4000;

const reportsDirectory = path.join(__dirname, "reports");

app.use(express.json());

// Validate target URL and prevent access to private network addresses
async function validateTarget(target) {
    let url;

    try {
        url = new URL(target);
    } catch {
        throw new Error("Invalid URL.");
    }

    if (
        url.protocol !== "https:" ||
        url.username ||
        url.password
    ) {
        throw new Error("Only public HTTPS URLs are allowed.");
    }

    const hostname = url.hostname.replace(/^\[|\]$/g, "");

    if (
        hostname === "localhost" ||
        hostname.endsWith(".localhost") ||
        ipaddr.isValid(hostname)
    ) {
        throw new Error("IP addresses and localhost are not allowed.");
    }

    const addresses = await dns.lookup(hostname, { all: true });

    if (!addresses.length) {
        throw new Error("Could not resolve hostname.");
    }

    for (const item of addresses) {
        let address = ipaddr.parse(item.address);

        if (
            address.kind() === "ipv6" &&
            address.isIPv4MappedAddress()
        ) {
            address = address.toIPv4Address();
        }

        if (address.range() !== "unicast") {
            throw new Error("Private or reserved network addresses are not allowed.");
        }
    }

    return url.toString();
}

// Start a new security scan
app.post("/api/scan", async (req, res) => {
    try {
        const { target } = req.body;

        if (!target || typeof target !== "string") {
            return res.status(400).json({
                error: "Please enter a valid URL."
            });
        }

        const safeTarget = await validateTarget(target);

        // Run headers analyzer
        const scanResult = await execFileAsync(
            process.execPath,
            [
                path.join(__dirname, "headers-test.js"),
                safeTarget
            ],
            {
                cwd: __dirname,
                timeout: 30000,
                windowsHide: true,
                maxBuffer: 1024 * 1024
            }
        );

        const reportMatch = scanResult.stdout.match(
            /\[\+\] Report saved:\s*(.+)/
        );

        if (!reportMatch) {
            throw new Error("Scanner did not generate a JSON report.");
        }

        const jsonPath = path.resolve(
            __dirname,
            reportMatch[1].trim()
        );

        if (!fs.existsSync(jsonPath)) {
            throw new Error("JSON report file was not found.");
        }

        // Generate HTML report
        await execFileAsync(
            process.execPath,
            [
                path.join(__dirname, "html-report.js"),
                jsonPath
            ],
            {
                cwd: __dirname,
                timeout: 15000,
                windowsHide: true
            }
        );

        const report = JSON.parse(
            fs.readFileSync(jsonPath, "utf8")
        );

        res.json({
            success: true,
            message: "Scan completed successfully.",
            report
        });

    } catch (error) {
        console.error("[SCAN ERROR]", error.message);

        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// Dashboard
app.get("/", (req, res) => {
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>XSS Scanner Dashboard</title>

<style>
* {
    box-sizing: border-box;
}

body {
    margin: 0;
    padding: 30px;
    background: #0f172a;
    color: #e2e8f0;
    font-family: Arial, sans-serif;
}

.container {
    max-width: 1100px;
    margin: auto;
}

.header {
    margin-bottom: 30px;
}

.header h1 {
    margin-bottom: 8px;
}

.muted {
    color: #94a3b8;
}

.card {
    background: #1e293b;
    padding: 24px;
    border-radius: 12px;
    margin-bottom: 20px;
}

.report {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 15px;
    padding: 16px 0;
    border-bottom: 1px solid #334155;
}

.report:last-child {
    border-bottom: none;
}

button {
    background: #2563eb;
    color: white;
    border: none;
    padding: 10px 16px;
    border-radius: 6px;
    cursor: pointer;
}

button:hover {
    background: #1d4ed8;
}

.empty {
    color: #94a3b8;
    padding: 20px 0;
}

@media(max-width: 600px) {
    body {
        padding: 15px;
    }

    .report {
        align-items: flex-start;
        flex-direction: column;
    }
}
</style>
</head>

<body>
<div class="container">

    <div class="header">
        <h1>Security Dashboard</h1>
        <p class="muted">XSS Scanner - Security Assessment Tool</p>
    </div>

    <div class="card">
        <h2>Scan Reports</h2>
        <p class="muted">Previously generated security reports</p>
        <div id="reports">Loading reports...</div>
    </div>

</div>

<script>
async function loadReports() {
    const container = document.getElementById("reports");

    try {
        const response = await fetch("/api/reports");

        if (!response.ok) {
            throw new Error("Could not load reports");
        }

        const reports = await response.json();

        container.replaceChildren();

        if (reports.length === 0) {
            container.textContent = "No reports found.";
            container.className = "empty";
            return;
        }

        for (const report of reports) {
            const row = document.createElement("div");
            row.className = "report";

            const info = document.createElement("div");

            const target = document.createElement("strong");
            target.textContent = report.target;

            const details = document.createElement("p");
            details.className = "muted";
            details.textContent =
                "Score: " + report.securityScore +
                "/100 | Risk: " + report.riskLevel;

            info.append(target, details);

            const button = document.createElement("button");
            button.textContent = "Open Report";

            button.addEventListener("click", () => {
                window.open(
                    "/reports/" + encodeURIComponent(report.htmlFile),
                    "_blank",
                    "noopener"
                );
            });

            row.append(info, button);
            container.appendChild(row);
        }

    } catch (error) {
        container.textContent = error.message;
        container.className = "empty";
    }
}

loadReports();
</script>

</body>
</html>
    `);
});
app.get("/new-scan", (req, res) => {
    res.sendFile(path.join(__dirname, "new-scan.html"));
});
// Get saved reports
app.get("/api/reports", (req, res) => {
    try {
        if (!fs.existsSync(reportsDirectory)) {
            return res.json([]);
        }

        const files = fs.readdirSync(reportsDirectory);

        const reports = files
            .filter(file => /^scan-\d+\.json$/.test(file))
            .map(file => {
                const report = JSON.parse(
                    fs.readFileSync(
                        path.join(reportsDirectory, file),
                        "utf8"
                    )
                );

                const htmlFile = files.find(name =>
                    /^report-\d+\.html$/.test(name) &&
                    name.includes(file.match(/\d+/)[0])
                );

                return {
                    file,
                    htmlFile: htmlFile || null,
                    target: report.target,
                    securityScore: report.securityScore,
                    riskLevel: report.riskLevel,
                    scannedAt: report.scannedAt
                };
            })
            .filter(report => report.htmlFile);

        res.json(reports);

    } catch (error) {
        res.status(500).json({
            error: "Failed to read reports."
        });
    }
});

// Open generated HTML reports
app.get("/reports/:filename", (req, res) => {
    const filename = req.params.filename;

    if (!/^report-\d+\.html$/.test(filename)) {
        return res.sendStatus(400);
    }

    const filePath = path.join(reportsDirectory, filename);

    if (!fs.existsSync(filePath)) {
        return res.sendStatus(404);
    }

    res.sendFile(filePath);
});

app.listen(PORT, "127.0.0.1", () => {
    console.log("================================");
    console.log("      SECURITY DASHBOARD");
    console.log("================================");
    console.log(`[+] Dashboard: http://127.0.0.1:${PORT}`);
});
