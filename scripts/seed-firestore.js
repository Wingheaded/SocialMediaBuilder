/**
 * Seed Firestore via REST API using Firebase CLI's stored refresh token.
 * Bypasses firebase-admin SDK entirely — pure HTTP calls.
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const https = require("https");

const PROJECT_ID = "social-tracker-dev";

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
  // 1) Load refresh token from Firebase CLI config
  const configPath = path.join(os.homedir(), ".config", "configstore", "firebase-tools.json");
  if (!fs.existsSync(configPath)) {
    console.error("Firebase CLI config not found at:", configPath);
    process.exit(1);
  }

  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const refreshToken = config.tokens?.refresh_token;
  if (!refreshToken) {
    console.error("No refresh_token found in Firebase CLI config.");
    process.exit(1);
  }
  console.log("Found Firebase CLI refresh token.");

  // 2) Exchange for access token
  console.log("Exchanging for access token...");
  const accessToken = await getAccessToken(refreshToken);
  console.log("Got access token.");

  // 3) Create clients/demo-client via Firestore REST API
  const firestoreBase = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

  const docFields = {
    fields: {
      name: { stringValue: "Demo Client" },
      status: { stringValue: "active" },
      createdAt: { timestampValue: new Date().toISOString() },
    },
  };

  console.log("\n--- Creating clients/demo-client ---");
  const createRes = await httpPost(
    "firestore.googleapis.com",
    `/v1/projects/${PROJECT_ID}/databases/(default)/documents/clients?documentId=demo-client`,
    docFields,
    { Authorization: `Bearer ${accessToken}` }
  );

  if (createRes.status === 200 || createRes.status === 201) {
    console.log("✅ Created clients/demo-client");
    const created = JSON.parse(createRes.body);
    console.log("   Path:", created.name);
    console.log("   Fields: name='Demo Client', status='active', createdAt=<timestamp>");
  } else if (createRes.status === 409) {
    console.log("⚠  clients/demo-client already exists (409 CONFLICT).");
  } else {
    console.error("❌ Failed to create clients/demo-client");
    console.error("   Status:", createRes.status);
    console.error("   Response:", createRes.body);
    process.exit(1);
  }

  console.log("\n⏭  Membership doc NOT created — Auth not yet enabled in social-tracker-dev.");
  console.log("   Once Auth is enabled and a test user exists, create:");
  console.log("   clients/demo-client/members/{USER_UID}  →  { role: 'admin' }");

  console.log("\n🏁 Seed complete.");
}

main().catch((err) => {
  console.error("❌ Seed failed:", err.message || err);
  process.exit(1);
});
