
const fs = require("fs");
const path = require("path");

const reportsDirectory = path.join(__dirname, "reports");

function loadReport(fileName) {
    const filePath = path.join(reportsDirectory, fileName);

    if (!fs.existsSync(filePath)) {
        throw new Error(`Report not found: ${fileName}`);
    }

    return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function compareReports(oldReport, newReport) {
    console.log("\n================================");
    console.log("       SCAN COMPARISON");
    console.log("================================");

    console.log("Target:", newReport.target);
    console.log("Old Score:", oldReport.securityScore);
    console.log("New Score:", newReport.securityScore);

    const difference =
        newReport.securityScore - oldReport.securityScore;

    console.log(
        "Score Difference:",
        difference > 0 ? `+${difference}` : difference
    );

    const oldFindings = new Map(
        oldReport.findings.map(item => [item.name, item])
    );

    const newFindings = new Map(
        newReport.findings.map(item => [item.name, item])
    );

    console.log("\n========== CHANGES ==========");

    for (const [name, current] of newFindings) {
        const previous = oldFindings.get(name);

        if (!previous) {
            console.log(`[NEW] ${name}: ${current.status}`);
            continue;
        }

        const statusChanged = previous.status !== current.status;

const valueChanged =
    JSON.stringify(previous.value ?? null) !==
    JSON.stringify(current.value ?? null);

if (statusChanged) {
    console.log(
        `[STATUS CHANGED] ${name}: ${previous.status} -> ${current.status}`
    );
}

if (valueChanged) {
    console.log(`[VALUE CHANGED] ${name}`);

    console.log("  Old:", previous.value ?? "Not configured");
    console.log("  New:", current.value ?? "Not configured");
}
    }

    for (const [name, previous] of oldFindings) {
        if (!newFindings.has(name)) {
            console.log(`[REMOVED] ${name}: ${previous.status}`);
        }
    }

    if (difference > 0) {
        console.log("\n[+] Security score improved.");
    } else if (difference < 0) {
        console.log("\n[!] Security score decreased.");
    } else {
        console.log("\n[=] Security score unchanged.");
    }
}

try {
    const oldFile = process.argv[2];
    const newFile = process.argv[3];

    if (!oldFile || !newFile) {
        console.log(
            "Usage: node compare-reports.js <old-report.json> <new-report.json>"
        );
        process.exit(1);
    }

    const oldReport = loadReport(oldFile);
    const newReport = loadReport(newFile);

    compareReports(oldReport, newReport);

} catch (error) {
    console.error("[-]", error.message);
    process.exitCode = 1;
}
