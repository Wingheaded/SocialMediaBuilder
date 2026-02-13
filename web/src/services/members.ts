import { arrayRemove, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Member } from '../types';

export async function updateMemberRole(clientId: string, memberId: string, role: Member['role']): Promise<void> {
    await updateDoc(doc(db, 'clients', clientId, 'members', memberId), {
        role,
        updatedAt: serverTimestamp(),
    });
}

export async function removeMember(clientId: string, memberId: string): Promise<void> {
    const batch = writeBatch(db);

    batch.delete(doc(db, 'clients', clientId, 'members', memberId));
    batch.update(doc(db, 'clients', clientId), {
        memberIds: arrayRemove(memberId),
        updatedAt: serverTimestamp(),
    });

    await batch.commit();
}
