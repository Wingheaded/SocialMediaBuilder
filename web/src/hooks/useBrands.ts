// useBrands — real-time brands for the active workspace
import { useEffect, useState, useCallback } from 'react';
import {
    collection,
    query,
    orderBy,
    onSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useWorkspace } from '../contexts/WorkspaceContext';
import type { Brand } from '../types';
import { createBrand, updateBrand, deleteBrand } from '../services/brands';

export function useBrands() {
    const { clientId } = useWorkspace();
    const [brands, setBrands] = useState<Brand[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!clientId) return;

        setLoading(true);
        const q = query(
            collection(db, 'clients', clientId, 'brands'),
            orderBy('name', 'asc')
        );

        const unsub = onSnapshot(q,
            (snap) => {
                const result = snap.docs.map(d => ({
                    id: d.id,
                    ...d.data(),
                    createdAt: d.data().createdAt?.toDate?.() || new Date(),
                })) as Brand[];

                setBrands(result);
                setLoading(false);
            },
            (err) => {
                console.error('Brands subscription error:', err);
                setError(err.message);
                setLoading(false);
            }
        );

        return unsub;
    }, [clientId]);

    const addBrand = useCallback(
        (brand: Omit<Brand, 'id' | 'createdAt'>) => createBrand(clientId, brand),
        [clientId]
    );

    const editBrand = useCallback(
        (brandId: string, updates: Partial<Brand>) => updateBrand(clientId, brandId, updates),
        [clientId]
    );

    const removeBrand = useCallback(
        (brandId: string) => deleteBrand(clientId, brandId),
        [clientId]
    );

    return { brands, loading, error, addBrand, editBrand, removeBrand };
}
