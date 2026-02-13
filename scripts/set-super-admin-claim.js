const path = require('path');
const admin = require('firebase-admin');

function parseArgs(argv) {
  const args = { email: null, uid: null, enabled: true };

  for (let i = 2; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--email') args.email = argv[i + 1];
    if (token === '--uid') args.uid = argv[i + 1];
    if (token === '--disable') args.enabled = false;
  }

  return args;
}

async function main() {
  const { email, uid, enabled } = parseArgs(process.argv);

  if (!email && !uid) {
    throw new Error('Provide --email <email> or --uid <uid>.');
  }

  const serviceAccountPath = path.resolve(__dirname, '../service-account.json');
  const serviceAccount = require(serviceAccountPath);

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  const auth = admin.auth();

  const userRecord = email
    ? await auth.getUserByEmail(email.trim().toLowerCase())
    : await auth.getUser(uid);

  const claims = {
    ...(userRecord.customClaims || {}),
    super_admin: enabled,
  };

  if (!enabled) {
    delete claims.super_admin;
  }

  await auth.setCustomUserClaims(userRecord.uid, claims);

  console.log(`Updated super_admin claim for ${userRecord.email || userRecord.uid}: ${enabled ? 'ENABLED' : 'DISABLED'}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
