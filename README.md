# Web Security Scanner

A Node.js-based web security assessment tool designed to identify common web security issues through automated scanning, HTTP security header analysis, and website crawling.

The project includes a web-based dashboard for managing scan reports, reviewing security findings, and generating HTML assessment reports.

## Features

### 1. XSS Detection
- Detects reflected input in web pages.
- Analyzes form inputs and reflected responses.
- Uses payload-based testing to identify potential Cross-Site Scripting (XSS) issues.
- Includes browser-based testing with Playwright.

### 2. Website Crawler
- Crawls pages within the target website's origin.
- Collects links and discovers pages for further analysis.
- Includes basic URL and IP address validation.
- Supports controlled crawling with page limits and request delays.

### 3. Security Headers Analysis
Analyzes HTTP response headers and checks for common security configurations:

- Content-Security-Policy (CSP)
- Strict-Transport-Security (HSTS)
- X-Content-Type-Options
- X-Frame-Options / CSP frame-ancestors
- Referrer-Policy
- Permissions-Policy

Each finding includes a status, severity, description, and potential security impact.

### 4. Security Scoring
- Calculates an educational security score from 0 to 100.
- Categorizes the assessment into LOW, MEDIUM, and HIGH risk levels.
- Provides a summary of PASS, WARNING, and WEAK findings.

### 5. Report Generation
- Saves scan results in JSON format.
- Generates detailed HTML security reports.
- Compares previously generated reports.
- Highlights changes in security findings and scores.

### 6. Web Dashboard
- Displays previously generated scan reports.
- Shows security scores and risk levels.
- Provides access to detailed HTML reports.
- Includes a New Scan page for submitting website URLs.
- Integrates the scanning process with the dashboard API.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| JavaScript | Application logic |
| Express.js | Dashboard and REST API |
| Axios | HTTP requests |
| Cheerio | HTML parsing |
| Playwright | Browser automation |
| ipaddr.js | IP address validation |
| HTML / CSS | Dashboard and reports |

## Project Structure

```text
web-security-scanner/
│
├── reports/               # Generated reports (not committed)
│
├── analyzer.js            # XSS response analysis
├── browser-test.js        # Browser-based XSS testing
├── compare-reports.js     # Report comparison
├── crawler.js             # Website crawler
├── crawler-test.js        # Crawler testing
├── dashboard.js           # Express dashboard and API
├── headers-analyzer.js    # Security header analysis
├── headers-test.js        # HTTP security header scanner
├── html-report.js         # HTML report generator
├── lab.js                 # Local vulnerable testing application
├── new-scan.html          # New scan interface
├── payloads.js            # XSS test payloads
├── scanner.js             # XSS scanner
├── package.json
├── package-lock.json
└── .gitignore
```

## Installation

### Prerequisites

- Node.js (18 or later recommended)
- npm
- Google Chrome (for browser testing)

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/web-security-scanner.git
```

### 2. Navigate to the project directory

```bash
cd web-security-scanner
```

### 3. Install dependencies

```bash
npm install
```

### 4. Install Playwright browser

```bash
npx playwright install chromium
```

If the Playwright browser download is unavailable, browser testing may require configuring an existing Chrome installation.

---

## Usage

### 1. Start the Security Dashboard

Run:

```bash
node dashboard.js
```

Open the dashboard in your browser:

```text
http://127.0.0.1:4000
```

### 2. Start a New Scan

1. Open the dashboard.
2. Navigate to the New Scan page.
3. Enter the target website URL.
4. Click **Start Scan**.
5. Wait for the scanning process to finish.
6. Return to the dashboard to view the generated report.

The dashboard communicates with the backend through its REST API.

### 3. Run Security Header Analysis from the CLI

```bash
node headers-test.js https://example.com
```

The scanner analyzes the HTTP response headers and generates a JSON report in the `reports` directory.

### 4. Generate an HTML Report

```bash
node html-report.js reports/scan-REPORT_ID.json
```

Replace `REPORT_ID` with the timestamp of an existing scan report.

### 5. Compare Two Reports

```bash
node compare-reports.js scan-OLD_ID.json scan-NEW_ID.json
```

This helps identify changes between two security assessments.

---

## API

The dashboard exposes the following endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Dashboard interface |
| GET | `/new-scan` | New scan interface |
| GET | `/api/reports` | Retrieve saved reports |
| POST | `/api/scan` | Start a new security header scan |
| GET | `/reports/:filename` | Open an HTML report |

### Example API Request

```http
POST /api/scan
Content-Type: application/json
```

Request body:

```json
{
  "target": "https://example.com"
}
```

The API returns the scan result and generated report data.

---

## Testing Environment

The project includes a local intentionally vulnerable application for testing.

Start the local lab:

```bash
node lab.js
```

The lab provides a controlled environment for experimenting with reflected XSS behavior.

Use the local lab to understand how reflected input can become an XSS vulnerability without testing unauthorized websites.

---

## Security Notice

This project is intended for educational purposes and authorized security assessments.

- Only scan websites and applications that you own or have explicit permission to test.
- XSS payload-based testing may interact with application inputs and should only be performed in authorized environments.
- The security score is an educational heuristic, not a comprehensive security rating.
- A PASS result does not guarantee that a security configuration is safe.
- Basic URL and IP validation does not replace production-grade network isolation or comprehensive SSRF protection.

Use the local testing environment whenever possible.

## Limitations

- Security header checks use simplified heuristic rules.
- XSS detection may produce false positives or false negatives.
- Website crawling is subject to page limits and same-origin restrictions.
- The tool does not replace a professional penetration test or a comprehensive vulnerability assessment.

## Future Improvements

- Advanced XSS detection and context-aware analysis.
- Improved crawler and URL discovery.
- More security header checks.
- Historical security score visualization.
- Exportable PDF reports.
- Authentication and user management.
- Improved scan configuration and scheduling.

## License

This project is released under the MIT License.

---

**Author:** Morteza Akbari  
**Project:** Web Security Scanner
