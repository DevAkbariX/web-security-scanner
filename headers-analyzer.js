
function analyzeHeaders(headers) {

    const findings = [];

    function add(name, status, severity, description, value = null) {
        const weights = {
    High: 20,
    Medium: 10,
    Low: 5,
    Info: 0
};

findings.push({
    name,
    status,
    severity,
    description,
    scoreImpact: weights[severity] || 0,
    ...(value ? { value } : {})
});
    }

    // 1. Content Security Policy
    const csp = headers["content-security-policy"];

    if (!csp) {
        add(
            "Content-Security-Policy",
            "WARNING",
            "Medium",
            "CSP header is missing. This may increase the impact of XSS vulnerabilities."
        );
    } else if (
        /unsafe-inline|unsafe-eval|\*/i.test(csp)
    ) {
        add(
            "Content-Security-Policy",
            "WEAK",
            "Medium",
            "CSP contains potentially risky directives. Review the complete policy.",
            csp
        );
    } else {
        add(
            "Content-Security-Policy",
            "PASS",
            "INFO",
            "CSP header is present. Its full policy still requires review.",
            csp
        );
    }

    // 2. Strict Transport Security
    const hsts = headers["strict-transport-security"];

    if (!hsts) {
        add(
            "Strict-Transport-Security",
            "WARNING",
            "Medium",
            "HSTS header is missing from this HTTPS response."
        );
    } else {
        const maxAge = hsts.match(/max-age=(\d+)/i);

        if (!maxAge || Number(maxAge[1]) < 31536000) {
            add(
                "Strict-Transport-Security",
                "WEAK",
                "Medium",
                "HSTS max-age is missing or shorter than one year.",
                hsts
            );
        } else {
            add(
                "Strict-Transport-Security",
                "PASS",
                "INFO",
                "HSTS max-age is at least one year.",
                hsts
            );
        }
    }

    // 3. X-Content-Type-Options
    const contentType = headers["x-content-type-options"];

    if (!contentType) {
        add(
            "X-Content-Type-Options",
            "WARNING",
            "Low",
            "Header is missing."
        );
    } else if (contentType.toLowerCase() !== "nosniff") {
        add(
            "X-Content-Type-Options",
            "WEAK",
            "Low",
            "Unexpected header value.",
            contentType
        );
    } else {
        add(
            "X-Content-Type-Options",
            "PASS",
            "INFO",
            "MIME sniffing protection is enabled.",
            contentType
        );
    }

    // 4. Clickjacking protection
    const xFrame = headers["x-frame-options"];
    const hasFrameAncestors = csp &&
        /frame-ancestors\s+[^;]+/i.test(csp);

    if (
        !xFrame &&
        !hasFrameAncestors
    ) {
        add(
            "Clickjacking Protection",
            "WARNING",
            "Medium",
            "Neither X-Frame-Options nor CSP frame-ancestors was detected."
        );
    } else {
        add(
            "Clickjacking Protection",
            "PASS",
            "INFO",
            "A framing protection mechanism was detected.",
            xFrame || "CSP frame-ancestors"
        );
    }

    // 5. Referrer Policy
    const referrer = headers["referrer-policy"];

    if (!referrer) {
        add(
            "Referrer-Policy",
            "WARNING",
            "Low",
            "Referrer policy is missing."
        );
    } else if (
        /unsafe-url/i.test(referrer)
    ) {
        add(
            "Referrer-Policy",
            "WEAK",
            "Low",
            "Policy may expose full URLs to other origins.",
            referrer
        );
    } else {
        add(
            "Referrer-Policy",
            "PASS",
            "INFO",
            "A referrer policy is configured.",
            referrer
        );
    }

    // 6. Permissions Policy
    const permissions = headers["permissions-policy"];

    if (!permissions) {
        add(
            "Permissions-Policy",
            "WARNING",
            "Info",
            "Header is missing. Review whether browser features need restrictions."
        );
    } else {
        add(
            "Permissions-Policy",
            "PASS",
            "INFO",
            "Permissions policy is configured.",
            permissions
        );
    }

    return findings;
}

module.exports = analyzeHeaders;
