/**
 * Shared workspace authentication and authorization middleware.
 *
 * Used by all AI generation Cloud Functions to enforce:
 *   1. Firebase Auth token presence
 *   2. workspaceId format validation (no path traversal)
 *   3. Workspace membership verification
 *   4. Role-based access control (admin / editor only)
 */

const { HttpsError } = require('firebase-functions/v2/https');

/**
 * Validates that workspaceId is a safe, non-empty Firestore document ID.
 * Prevents path traversal and accidental collection nesting.
 *
 * @param {string} workspaceId
 */
function validateWorkspaceId(workspaceId) {
    if (!workspaceId || typeof workspaceId !== 'string') {
        throw new HttpsError('invalid-argument', 'workspaceId is required and must be a string.');
    }

    const trimmed = workspaceId.trim();
    if (trimmed.length === 0 || trimmed.length > 128) {
        throw new HttpsError('invalid-argument', 'workspaceId must be between 1 and 128 characters.');
    }

    // Block path separators and Firestore special patterns
    if (/[\/\\\.]/.test(trimmed) || trimmed.startsWith('__') || trimmed.startsWith('.')) {
        throw new HttpsError('invalid-argument', 'workspaceId contains invalid characters.');
    }
}

/**
 * Verifies that the calling user is an authenticated member of the given
 * workspace with an admin or editor role.
 *
 * @param {import('firebase-admin/firestore').Firestore} db
 * @param {string} uid          - Firebase Auth UID
 * @param {string} workspaceId  - Firestore workspace doc ID
 * @throws {HttpsError} on missing auth, non-membership, or insufficient role
 */
async function verifyWorkspaceMembership(db, uid, workspaceId) {
    // 1. Format validation
    validateWorkspaceId(workspaceId);

    // 2. Membership check
    const memberDoc = await db
        .collection('clients')
        .doc(workspaceId)
        .collection('members')
        .doc(uid)
        .get();

    if (!memberDoc.exists) {
        throw new HttpsError(
            'permission-denied',
            'You are not a member of this workspace.'
        );
    }

    // 3. Role check: only admin and editor may generate AI content
    const role = memberDoc.data().role;
    if (role !== 'admin' && role !== 'editor') {
        throw new HttpsError(
            'permission-denied',
            `Role '${role}' is not permitted to generate AI content. Required: admin or editor.`
        );
    }
}

/**
 * Asserts that the callable request contains a valid Firebase Auth context.
 *
 * @param {Object} request - Cloud Function callable request
 * @throws {HttpsError} if unauthenticated
 */
function requireAuth(request) {
    if (!request.auth) {
        throw new HttpsError(
            'unauthenticated',
            'User must be authenticated to use this endpoint.'
        );
    }
}

module.exports = {
    requireAuth,
    validateWorkspaceId,
    verifyWorkspaceMembership,
};
