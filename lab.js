
const express = require("express");

const app = express();

app.get("/", (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>XSS Security Lab</title>
        </head>
        <body>
            <h1>XSS Security Lab</h1>

            <form action="/search" method="GET">
                <input
                    name="q"
                    placeholder="Search something..."
                />

                <button type="submit">Search</button>
            </form>
        </body>
        </html>
    `);
});

app.get("/search", (req, res) => {

    const query = req.query.q || "";

    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Search Results</title>
        </head>
        <body>
            <h1>Search Results</h1>
            <p>You searched for: ${query}</p>
            <a href="/">Back</a>
        </body>
        </html>
    `);
});

app.listen(3000, () => {
    console.log("--------------------------------");
    console.log("XSS Security Lab");
    console.log("Server: http://localhost:3000");
    console.log("--------------------------------");
});
