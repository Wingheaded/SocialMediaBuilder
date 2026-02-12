// Brands Firestore Service — CRUD operations scoped to a client
import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    doc,
    query,
    orderBy,
    serverTimestamp,
    deleteDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Brand } from '../types';

function brandsRef(clientId: string) {
    return collection(db, 'clients', clientId, 'brands');
}

export async function getBrands(clientId: string): Promise<Brand[]> {
    const q = query(brandsRef(clientId), orderBy('name', 'asc'));
    const snap = await getDocs(q);

    return snap.docs.map(d => ({
        id: d.id,
        ...d.data(),
        createdAt: d.data().createdAt?.toDate?.() || new Date(),
    })) as Brand[];
}

export async function createBrand(clientId: string, brand: Omit<Brand, 'id' | 'createdAt'>): Promise<string> {
    const docRef = await addDoc(brandsRef(clientId), {
        ...brand,
        createdAt: serverTimestamp(),
    });
    return docRef.id;
}

export async function updateBrand(clientId: string, brandId: string, updates: Partial<Brand>): Promise<void> {
    const { id, ...data } = updates;
    await updateDoc(doc(db, 'clients', clientId, 'brands', brandId), data);
}

export async function deleteBrand(clientId: string, brandId: string): Promise<void> {
    await deleteDoc(doc(db, 'clients', clientId, 'brands', brandId));
}
