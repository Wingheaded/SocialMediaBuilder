/**
 * Create admin membership for a specific user using REST API + Firebase CLI token.
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const https = require("https");

const PROJECT_ID = "social-tracker-dev";
const TARGET_UID = "A8Yaj8u36nhEhJxDeVDQXm5sQmo2"; // José António
const CLIENT_ID = "demo-client";

function httpPost(hostname, urlPath, body, headers) {
    return new Promise((resolve, reject) => {
        const data = typeof body === "string" ? body : JSON.stringify(body);
        const opts = {
            hostname,
            path: urlPath,
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(data),
                ...headers,
            },
        };
        const req = https.request(opts, (res) => {
            let out = "";
            res.on("data", (c) => (out += c));
            res.on("end", () => resolve({ status: res.statusCode, body: out }));
        });
        req.on("error", reject);
        req.write(data);
        req.end();
    });
}

async function getAccessToken(refreshToken) {
    const clientId = "563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com";
    const clientSecret = "j9iVZfS8kkCEFUPaAeJV0sAi";
    const body = `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}&client_id=${clientId}&client_secret=${clientSecret}`;

    const res = await httpPost("oauth2.googleapis.com", "/token", body, {
        "Content-Type": "application/x-www-form-urlencoded",
        "Content-Length": Buffer.byteLength(body),
    });

    const parsed = JSON.parse(res.body);
    if (!parsed.access_token) throw new Error("Token exchange failed: " + res.body);
    return parsed.access_token;
}

async function main() {
    // 1) Load refresh token
    const configPath = path.join(os.homedir(), ".config", "configstore", "firebase-tools.json");
    if (!fs.existsSync(configPath)) {
        console.error("Firebase CLI config not found at:", configPath);
        process.exit(1);
    }

    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    const refreshToken = config.tokens?.refresh_token;
    if (!refreshToken) {
        console.error("No refresh_token found.");
        process.exit(1);
    }

    const accessToken = await getAccessToken(refreshToken);
    console.log("Got access token.");

    // 2) Create membership doc
    const docFields = {
        fields: {
            role: { stringValue: "admin" },
            joinedAt: { timestampValue: new Date().toISOString() },
        },
    };

    console.log(`\nCreating membership for ${TARGET_UID} in ${CLIENT_ID}...`);
    const createRes = await httpPost(
        "firestore.googleapis.com",
        `/v1/projects/${PROJECT_ID}/databases/(default)/documents/clients/${CLIENT_ID}/members?documentId=${TARGET_UID}`,
        docFields,
        { Authorization: `Bearer ${accessToken}` }
    );

    if (createRes.status === 200 || createRes.status === 201) {
        console.log("✅ Created membership (role: admin)");
    } else if (createRes.status === 409) {
        console.log("⚠  Membership already exists (409 CONFLICT).");
    } else {
        console.error("❌ Failed to create membership");
        console.error("   Status:", createRes.status);
        console.error("   Response:", createRes.body);
        process.exit(1);
    }
}

main().catch(console.error);
