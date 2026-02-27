const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

initializeApp();

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function toOptionalString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function slugifyWorkspaceName(name) {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

async function generateUniqueWorkspaceSlug(db, name) {
  const baseSlug = slugifyWorkspaceName(name) || 'workspace';

  for (let suffix = 0; suffix < 200; suffix += 1) {
    const candidate = suffix === 0 ? baseSlug : `${baseSlug}-${suffix + 1}`;
    const slugSnap = await db
      .collection('clients')
      .where('slug', '==', candidate)
      .limit(1)
      .get();

    if (slugSnap.empty) {
      return candidate;
    }
  }

  throw new HttpsError('resource-exhausted', 'Could not allocate a unique workspace slug.');
}

async function assertSlugAvailable(db, slug) {
  const existing = await db
    .collection('clients')
    .where('slug', '==', slug)
    .limit(1)
    .get();

  if (!existing.empty) {
    throw new HttpsError('already-exists', `Workspace slug "${slug}" is already in use.`);
  }
}

function requireSuperAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required.');
  }

  if (request.auth.token.super_admin !== true) {
    throw new HttpsError('permission-denied', 'Only super admins can create workspaces.');
  }
}

function parseCreateWorkspaceInput(data) {
  const input = data || {};
  const name = toOptionalString(input.name);
  const slugInput = toOptionalString(input.slug);
  const logo = toOptionalString(input.logo);
  const timezone = toOptionalString(input.timezone);
  const ownerEmail = toOptionalString(input.ownerEmail);

  if (!name || name.length < 2) {
    throw new HttpsError('invalid-argument', 'Workspace name must have at least 2 characters.');
  }

  if (ownerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
    throw new HttpsError('invalid-argument', 'Owner email is invalid.');
  }

  const slug = slugInput ? slugifyWorkspaceName(slugInput) : null;
  if (!slug || slug.length < 2) {
    throw new HttpsError(
      'invalid-argument',
      'Workspace slug must have at least 2 characters and use letters, numbers, or hyphens.'
    );
  }

  return {
    name,
    slug,
    logo,
    timezone,
    ownerEmail: ownerEmail ? normalizeEmail(ownerEmail) : null,
  };
}

function parseDeleteWorkspaceInput(data) {
  const workspaceId = toOptionalString(data?.workspaceId);
  if (!workspaceId) {
    throw new HttpsError('invalid-argument', 'workspaceId is required.');
  }
  if (workspaceId.includes('/')) {
    throw new HttpsError('invalid-argument', 'workspaceId is invalid.');
  }

  return { workspaceId };
}

async function deleteRootInvites(db, workspaceId) {
  const invitesSnap = await db
    .collection('client_invites')
    .where('clientId', '==', workspaceId)
    .get();

  if (invitesSnap.empty) return;

  const docs = invitesSnap.docs;
  for (let i = 0; i < docs.length; i += 450) {
    const batch = db.batch();
    docs.slice(i, i + 450).forEach((inviteDoc) => {
      batch.delete(inviteDoc.ref);
    });
    await batch.commit();
  }
}

exports.createWorkspace = onCall(async (request) => {
  requireSuperAdmin(request);

  const db = getFirestore();
  const auth = getAuth();
  const input = parseCreateWorkspaceInput(request.data);

  const requesterUid = request.auth.uid;
  const requesterEmail = normalizeEmail(request.auth.token.email || '');
  let slug = input.slug;
  if (slug) {
    await assertSlugAvailable(db, slug);
  } else {
    slug = await generateUniqueWorkspaceSlug(db, input.name);
  }
  const workspaceTimezone = input.timezone || 'Europe/Lisbon';

  let ownerUid = requesterUid;
  let ownerEmail = requesterEmail || null;
  let ownerDisplayName = request.auth.token.name || '';

  if (input.ownerEmail && input.ownerEmail !== requesterEmail) {
    try {
      const ownerUser = await auth.getUserByEmail(input.ownerEmail);
      ownerUid = ownerUser.uid;
      ownerEmail = normalizeEmail(ownerUser.email || input.ownerEmail);
      ownerDisplayName = ownerUser.displayName || '';
    } catch (error) {
      throw new HttpsError(
        'invalid-argument',
        `Owner user not found for email: ${input.ownerEmail}`
      );
    }
  }

  const workspaceRef = db.collection('clients').doc();
  const memberRef = workspaceRef.collection('members').doc(ownerUid);
  const batch = db.batch();

  batch.set(workspaceRef, {
    name: input.name,
    slug,
    logo: input.logo,
    timezone: workspaceTimezone,
    status: 'active',
    memberIds: [ownerUid],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
    createdBy: requesterUid,
    ownerUid,
  });

  batch.set(memberRef, {
    userId: ownerUid,
    email: ownerEmail,
    displayName: ownerDisplayName,
    role: 'admin',
    joinedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();

  return {
    workspaceId: workspaceRef.id,
    slug,
  };
});

exports.deleteWorkspace = onCall(async (request) => {
  requireSuperAdmin(request);

  const db = getFirestore();
  const { workspaceId } = parseDeleteWorkspaceInput(request.data);
  const workspaceRef = db.collection('clients').doc(workspaceId);
  const workspaceSnap = await workspaceRef.get();

  if (!workspaceSnap.exists) {
    throw new HttpsError('not-found', 'Workspace not found.');
  }

  await deleteRootInvites(db, workspaceId);
  await db.recursiveDelete(workspaceRef);

  return { deleted: true };
});

const { generateAIContent } = require('./src/generateAIContent');
const { generateAIImage } = require('./src/generateAIImage');
const { generateInspirationSources } = require('./src/generateInspirationSources');

exports.generateAIContent = generateAIContent;
exports.generateAIImage = generateAIImage;
exports.generateInspirationSources = generateInspirationSources;
