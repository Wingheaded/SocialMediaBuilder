/**
 * Seed Firestore via REST API.
 * Replaces firebase-admin SDK usage to avoid credential/ADC issues.
 */
const fs = require("fs");
const path = require("path");
const os = require("os");
const https = require("https");

const PROJECT_ID = "social-tracker-dev";
const CLIENT_ID = "demo-client";

// --- OAuth Helpers ---

function httpRequest(method, hostname, path, body, headers) {
  return new Promise((resolve, reject) => {
    const data = body ? (typeof body === "string" ? body : JSON.stringify(body)) : "";
    const opts = {
      hostname,
      path,
      method,
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
        ...headers,
      },
    };
    const req = https.request(opts, (res) => {
      let out = "";
      res.on("data", (c) => (out += c));
      res.on("end", () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(JSON.parse(out));
        } else {
          resolve({ error: true, status: res.statusCode, body: out });
        }
      });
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

  const res = await httpRequest("POST", "oauth2.googleapis.com", "/token", body, {
    "Content-Type": "application/x-www-form-urlencoded",
  });

  if (res.error) throw new Error("Token exchange failed: " + res.body);
  return res.access_token;
}

// --- Firestore Helpers ---

async function patchDocument(accessToken, docPath, fields) {
  // Use PATCH to upsert/merge
  // docPath relative to database root: e.g. "clients/demo-client"
  const urlPath = `/v1/projects/${PROJECT_ID}/databases/(default)/documents/${docPath}`;

  // Construct Firestore REST JSON
  // fields should be in { field: { type: value } } format
  const body = { fields };

  console.log(`Writing ${docPath}...`);
  const res = await httpRequest("PATCH", "firestore.googleapis.com", urlPath, body, {
    Authorization: `Bearer ${accessToken}`,
  });

  if (res.error) {
    console.error(`❌ Failed to write ${docPath}:`, res.status, res.body);
  } else {
    console.log(`✅ Wrote ${docPath}`);
  }
}

// --- Main ---

async function main() {
  // 1. Get Token
  const configPath = path.join(os.homedir(), ".config", "configstore", "firebase-tools.json");
  if (!fs.existsSync(configPath)) {
    console.error("Config not found:", configPath);
    process.exit(1);
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const refreshToken = config.tokens?.refresh_token;
  if (!refreshToken) {
    console.error("No refresh token.");
    process.exit(1);
  }

  const accessToken = await getAccessToken(refreshToken);
  console.log("Got access token.");

  // 2. Seed Data

  // Client: clients/demo-client
  await patchDocument(accessToken, `clients/${CLIENT_ID}`, {
    name: { stringValue: "Demo Client" },
    status: { stringValue: "active" },
    updatedAt: { timestampValue: new Date().toISOString() },
  });

  // Settings: clients/demo-client/settings/general
  await patchDocument(accessToken, `clients/${CLIENT_ID}/settings/general`, {
    timezone: { stringValue: "UTC" },
    dateFormat: { stringValue: "YYYY-MM-DD" },
    features: {
      mapValue: {
        fields: {
          linkedin: { booleanValue: true },
          instagram: { booleanValue: false },
        }
      }
    }
  });

  // Brand: clients/demo-client/brands/acme-corp
  await patchDocument(accessToken, `clients/${CLIENT_ID}/brands/acme-corp`, {
    name: { stringValue: "Acme Corp" },
    color: { stringValue: "#FF5733" },
    status: { stringValue: "active" },
    createdAt: { timestampValue: new Date().toISOString() },
  });

  // Post: clients/demo-client/posts/sample-welcome
  await patchDocument(accessToken, `clients/${CLIENT_ID}/posts/sample-welcome`, {
    content: { stringValue: "Welcome to Social Media Tracker! 🚀" },
    status: { stringValue: "draft" },
    platform: { stringValue: "linkedin" },
    brandId: { stringValue: "acme-corp" },
    scheduledTime: { nullValue: null },
    createdAt: { timestampValue: new Date().toISOString() },
    createdBy: { stringValue: "system" },
  });

  console.log("\n🏁 Seed complete.");
}

main().catch(console.error);
