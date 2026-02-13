import {
    arrayUnion,
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDocs,
    orderBy,
    query,
    runTransaction,
    serverTimestamp,
    setDoc,
    where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ClientInvite, InviteRole, User } from '../types';

const INVITE_EXPIRY_DAYS = 14;

function normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
}

function inviteDocRef(clientId: string, email: string) {
    return doc(db, 'clients', clientId, 'invites', normalizeEmail(email));
}

function rootInviteDocRef(clientId: string, email: string) {
    const normalizedEmail = normalizeEmail(email);
    return doc(db, 'client_invites', `${clientId}__${normalizedEmail}`);
}

function computeInviteExpiryDate(): Date {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRY_DAYS);
    return expiresAt;
}

function isInviteExpired(invite: { expiresAt?: Date | null }): boolean {
    if (!invite.expiresAt) return false;
    return invite.expiresAt.getTime() <= Date.now();
}

export async function createInvite(
    clientId: string,
    email: string,
    role: InviteRole,
    invitedBy: string,
    workspaceName?: string
): Promise<void> {
    const normalizedEmail = normalizeEmail(email);
    const safeWorkspaceName = workspaceName?.trim() || 'your workspace';
    const expiresAt = computeInviteExpiryDate();

    // 1. Create the invite document
    try {
        await setDoc(inviteDocRef(clientId, normalizedEmail), {
            email: normalizedEmail,
            clientId,
            role,
            invitedBy,
            createdAt: serverTimestamp(),
            expiresAt,
        });

        await setDoc(rootInviteDocRef(clientId, normalizedEmail), {
            email: normalizedEmail,
            clientId,
            role,
            invitedBy,
            createdAt: serverTimestamp(),
            expiresAt,
        });
    } catch (error) {
        console.error("Error creating invite document in Firestore:", error);
        throw error;
    }

    // 2. Trigger the email extension
    try {
        await addDoc(collection(db, 'mail'), {
            to: normalizedEmail,
            message: {
                subject: `You were invited to ${safeWorkspaceName} on Social Media Tracker`,
                html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2>Welcome!</h2>
                        <p>You have been invited to join <strong>${safeWorkspaceName}</strong> on <strong>Social Media Tracker</strong>.</p>
                        <p>Role: <strong>${role}</strong></p>
                        <p>This invite expires in <strong>${INVITE_EXPIRY_DAYS} days</strong>.</p>
                        <div style="margin: 24px 0;">
                            <a href="${window.location.origin}" style="background-color: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 4px;">
                                Accept Invitation
                            </a>
                        </div>
                        <p style="color: #666; font-size: 14px;">
                            If you didn't expect this invitation, you can ignore this email.
                        </p>
                    </div>
                `,
            },
        });
    } catch (error) {
        console.error("Error triggering email in 'mail' collection:", error);
        // We don't throw here to ensure the invite is still considered "created" even if email fails
        // Or we could throw if email is critical. For now, let's log it.
    }
}

export async function listInvites(clientId: string): Promise<ClientInvite[]> {
    const invitesQuery = query(
        collection(db, 'clients', clientId, 'invites'),
        orderBy('createdAt', 'desc')
    );

    const snap = await getDocs(invitesQuery);
    return snap.docs.map((inviteDoc) => ({
        id: inviteDoc.id,
        ...inviteDoc.data(),
        createdAt: inviteDoc.data().createdAt?.toDate?.() || undefined,
        expiresAt: inviteDoc.data().expiresAt?.toDate?.() || undefined,
    })) as ClientInvite[];
}

export async function revokeInvite(clientId: string, inviteId: string): Promise<void> {
    await deleteDoc(doc(db, 'clients', clientId, 'invites', inviteId));
    await deleteDoc(rootInviteDocRef(clientId, inviteId));
}

export async function acceptPendingInvitesForUser(user: User): Promise<number> {
    if (!user.email) return 0;

    const normalizedEmail = normalizeEmail(user.email);
    const invitesQuery = query(
        collection(db, 'client_invites'),
        where('email', '==', normalizedEmail)
    );

    const snap = await getDocs(invitesQuery);
    if (snap.empty) return 0;

    let acceptedCount = 0;

    for (const inviteSnap of snap.docs) {
        const inviteRef = inviteSnap.ref;
        const inviteData = inviteSnap.data();
        const clientId = inviteData.clientId as string;
        const role = inviteData.role as InviteRole;
        const expiresAt = inviteData.expiresAt?.toDate?.() || null;

        if (!clientId || !role) continue;

        const memberRef = doc(db, 'clients', clientId, 'members', user.uid);
        const clientRef = doc(db, 'clients', clientId);
        const clientInviteRef = inviteDocRef(clientId, normalizedEmail);

        if (isInviteExpired({ expiresAt })) {
            try {
                await deleteDoc(inviteRef);
                await deleteDoc(clientInviteRef);
            } catch {
                // no-op
            }
            continue;
        }

        try {
            const accepted = await runTransaction(db, async (tx) => {
                const inviteDoc = await tx.get(inviteRef);
                if (!inviteDoc.exists()) return false;

                const clientSnap = await tx.get(clientRef);
                if (!clientSnap.exists()) {
                    tx.delete(inviteRef);
                    tx.delete(clientInviteRef);
                    return false;
                }

                tx.set(memberRef, {
                    userId: user.uid,
                    email: normalizedEmail,
                    displayName: user.displayName || '',
                    role,
                    joinedAt: serverTimestamp(),
                }, { merge: true });

                tx.update(clientRef, {
                    memberIds: arrayUnion(user.uid),
                    updatedAt: serverTimestamp(),
                });

                tx.delete(inviteRef);
                tx.delete(clientInviteRef);
                return true;
            });

            if (accepted) acceptedCount += 1;
        } catch (error) {
            console.warn(`Skipping invite for client '${clientId}' due to acceptance error`, error);

            // Clean up stale root invite so users don't get stuck on "pending invite" forever.
            // Ignore cleanup failures intentionally.
            try {
                await deleteDoc(inviteRef);
                await deleteDoc(clientInviteRef);
            } catch {
                // no-op
            }
        }
    }

    return acceptedCount;
}
