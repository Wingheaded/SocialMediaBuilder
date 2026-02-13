// Mock types from source to avoid complex relative imports if needed, 
// or import them directly if tsx handles it well. 
// We'll try to replicate the logic function here to isolate it from Firestore dependencies.

type NotificationPreferenceKey =
    | 'postChangeNotesCreate'
    | 'postChangeNotesUpdate'
    | 'postPendingApproval'
    | 'postApproved'
    | 'postRejected'
    | 'postPosted'
    | 'postError';

type WorkspaceNotificationPreferences = Partial<Record<NotificationPreferenceKey, boolean>> & {
    criticalOnly?: boolean;
};

const DEFAULT_NOTIFICATION_PREFERENCES: Record<NotificationPreferenceKey, boolean> = {
    postChangeNotesCreate: true,
    postChangeNotesUpdate: true,
    postPendingApproval: true,
    postApproved: true,
    postRejected: true,
    postPosted: true,
    postError: true,
};

function isNotificationEnabled(
    preferences: WorkspaceNotificationPreferences,
    key: NotificationPreferenceKey,
): boolean {
    // Critical Only Mode: Only allow rejected, error, and posted events
    if (preferences.criticalOnly) {
        const CRITICAL_KEYS: NotificationPreferenceKey[] = ['postRejected', 'postError', 'postPosted'];
        if (!CRITICAL_KEYS.includes(key)) return false;
    }

    const value = preferences[key];
    if (typeof value === 'boolean') return value;
    return DEFAULT_NOTIFICATION_PREFERENCES[key];
}

console.log('--- Notification Logic Verification ---');

function assert(condition: boolean, message: string) {
    if (condition) {
        console.log(`[PASS] ${message}`);
    } else {
        console.error(`[FAIL] ${message}`);
        process.exit(1);
    }
}

// Test Case 1: Defaults (No prefs set)
const emptyPrefs: WorkspaceNotificationPreferences = {};
assert(isNotificationEnabled(emptyPrefs, 'postApproved') === true, 'Default allows Approved');
assert(isNotificationEnabled(emptyPrefs, 'postError') === true, 'Default allows Error');

// Test Case 2: Specific Overrides
const disabledApproved: WorkspaceNotificationPreferences = { postApproved: false };
assert(isNotificationEnabled(disabledApproved, 'postApproved') === false, 'Override disables Approved');
assert(isNotificationEnabled(disabledApproved, 'postError') === true, 'Other keys remain default');

// Test Case 3: Critical Only Mode
const criticalOnly: WorkspaceNotificationPreferences = { criticalOnly: true };

// criticalOnly should suppress non-critical
assert(isNotificationEnabled(criticalOnly, 'postPendingApproval') === false, 'Critical Only blocks Pending Approval');
assert(isNotificationEnabled(criticalOnly, 'postChangeNotesCreate') === false, 'Critical Only blocks Create Notes');
assert(isNotificationEnabled(criticalOnly, 'postApproved') === false, 'Critical Only blocks Approved');

// criticalOnly should allow critical
assert(isNotificationEnabled(criticalOnly, 'postRejected') === true, 'Critical Only allows Rejected');
assert(isNotificationEnabled(criticalOnly, 'postError') === true, 'Critical Only allows Error');
assert(isNotificationEnabled(criticalOnly, 'postPosted') === true, 'Critical Only allows Posted');

// Test Case 4: Critical Only + Specific Disable
// If criticalOnly is on, but we specifically disable Error, it should arguably be disabled.
// The logic `if (!CRITICAL_KEYS.includes(key)) return false;` comes first.
// Then it checks `preferences[key]`.
const criticalButNoPosted: WorkspaceNotificationPreferences = { criticalOnly: true, postPosted: false };
assert(isNotificationEnabled(criticalButNoPosted, 'postPosted') === false, 'Specific disable overrides Critical Only (for critical keys)');

// ... (keep existing assertions) ...

assert(isNotificationEnabled(criticalButNoPosted, 'postPosted') === false, 'Specific disable overrides Critical Only (for critical keys)');

// --- Helper Logic for Fallback Verification ---
interface MockMember {
    id: string;
    email: string;
    role: 'admin' | 'editor' | 'viewer';
}

function uniqueEmails(emails: string[]): string[] {
    return Array.from(new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean)));
}

function getRoleRecipientEmails(
    members: MockMember[],
    roles: MockMember['role'][],
    excludedUserId?: string
): string[] {
    return uniqueEmails(
        members
            .filter((member) => roles.includes(member.role) && member.id !== excludedUserId)
            .map((member) => member.email)
    );
}

function addFallbackActorRecipientIfNeeded(
    recipients: string[],
    members: MockMember[],
    actorUserId?: string
): string[] {
    if (recipients.length > 0 || !actorUserId) return recipients;

    const actor = members.find((member) => member.id === actorUserId);
    if (!actor) return recipients;

    // Only fallback to actor if they have permissions to act (admin/editor)
    if (actor.role !== 'admin' && actor.role !== 'editor') return recipients;

    return uniqueEmails([...recipients, actor.email]);
}

// Test Case 5: Single Member Fallback
console.log('--- Fallback Logic Verification ---');

const soloAdmin: MockMember = { id: 'user1', email: 'admin@test.com', role: 'admin' };
const membersList = [soloAdmin];

// Scenario: Solo admin creates a post. 
// 1. getRoleRecipientEmails excludes the actor (user1). Result: []
const initialRecipients = getRoleRecipientEmails(membersList, ['admin', 'editor'], 'user1');
assert(initialRecipients.length === 0, 'Initial recipients excludes actor');

// 2. addFallbackActorRecipientIfNeeded sees empty list, adds actor back.
const finalRecipients = addFallbackActorRecipientIfNeeded(initialRecipients, membersList, 'user1');
assert(finalRecipients.length === 1, 'Fallback adds actor back');
assert(finalRecipients[0] === 'admin@test.com', 'Fallback recipient is the admin');

// Test Case 6: Multi-member (No Fallback needed)
const otherAdmin: MockMember = { id: 'user2', email: 'other@test.com', role: 'admin' };
const multiMembers = [soloAdmin, otherAdmin];

// Scenario: user1 creates post. user2 should get it.
const multiRecipients = getRoleRecipientEmails(multiMembers, ['admin', 'editor'], 'user1');
assert(multiRecipients.length === 1, 'Multi-member recipients found other admin');
assert(multiRecipients[0] === 'other@test.com', 'Recipient is other admin');

const finalMultiRecipients = addFallbackActorRecipientIfNeeded(multiRecipients, multiMembers, 'user1');
assert(finalMultiRecipients.length === 1, 'Fallback does NOT add actor if recipients exist');
assert(finalMultiRecipients[0] === 'other@test.com', 'Recipient remains other admin');


console.log('--- Notification Logic Verification Complete ---');
