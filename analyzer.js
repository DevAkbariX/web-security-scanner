
const cheerio = require("cheerio");

function analyzeResponse(html, marker) {

    const $ = cheerio.load(html);
    const findings = [];

    function addFinding(context, location, value) {
        findings.push({
            context,
            location,
            value: value.substring(0, 150)
        });
    }

    function inspectNode(node, path = "html") {

        if (!node) return;

        // Check text nodes
        if (node.type === "text" && node.data?.includes(marker)) {

            const parent = node.parent;
            const parentTag = parent?.name || "unknown";

            let context = "HTML Text";

            if (parentTag === "script") {
                context = "JavaScript Context";
            } else if (parentTag === "style") {
                context = "CSS Context";
            }

            addFinding(
                context,
                `${path} > ${parentTag}`,
                node.data
            );
        }

        // Check HTML attributes
        if (node.attribs) {

            for (const [name, value] of Object.entries(node.attribs)) {

                if (value.includes(marker)) {

                    let context = "HTML Attribute";

                    if (name.toLowerCase().startsWith("on")) {
                        context = "Event Handler Attribute";
                    }

                    addFinding(
                        context,
                        `${path} > ${node.name}[${name}]`,
                        value
                    );
                }
            }
        }

        // Check child nodes recursively
        if (node.children) {

            for (const child of node.children) {

                inspectNode(
                    child,
                    `${path} > ${node.name || "document"}`
                );
            }
        }
    }

    inspectNode($.root()[0]);

    return findings;
}

module.exports = analyzeResponse;
