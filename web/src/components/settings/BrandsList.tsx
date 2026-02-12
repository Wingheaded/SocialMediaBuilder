// BrandsList — Manager for the client's brands
import { useState } from 'react';
import { useBrands } from '../../hooks/useBrands';
import { BrandFormDialog } from './BrandFormDialog';
import type { Brand } from '../../types';
import './BrandsList.css';

export function BrandsList() {
    const { brands, loading, addBrand, editBrand, removeBrand } = useBrands();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingBrand, setEditingBrand] = useState<Brand | undefined>(undefined);

    const handleEdit = (brand: Brand) => {
        setEditingBrand(brand);
        setIsDialogOpen(true);
    };

    const handleCreate = () => {
        setEditingBrand(undefined);
        setIsDialogOpen(true);
    };

    const handleSave = async (brandData: Omit<Brand, 'id' | 'createdAt'>) => {
        if (editingBrand) {
            await editBrand(editingBrand.id, brandData);
        } else {
            await addBrand(brandData);
        }
        setIsDialogOpen(false);
    };

    const handleDelete = async (brandId: string) => {
        await removeBrand(brandId);
        setIsDialogOpen(false);
    };

    if (loading) return <div className="loading-spinner" />;

    return (
        <div className="brands-manager">
            <div className="brands-header">
                <div>
                    <h1>Brands</h1>
                    <p className="text-muted">Manage the brands you create content for.</p>
                </div>
                <button className="btn btn--primary" onClick={handleCreate}>
                    + Add Brand
                </button>
            </div>

            <div className="brands-grid">
                {brands.map(brand => (
                    <div key={brand.id} className="brand-card" onClick={() => handleEdit(brand)}>
                        <div
                            className="brand-card-color"
                            style={{ backgroundColor: brand.color }}
                        />
                        <div className="brand-card-content">
                            <h3>{brand.name}</h3>
                            <span className={`status-badge status-badge--${brand.status}`}>
                                {brand.status}
                            </span>
                        </div>
                    </div>
                ))}

                {brands.length === 0 && (
                    <div className="empty-state">
                        <p>No brands yet. Add your first client/brand to get started.</p>
                    </div>
                )}
            </div>

            {isDialogOpen && (
                <BrandFormDialog
                    open={isDialogOpen}
                    initialData={editingBrand}
                    onClose={() => setIsDialogOpen(false)}
                    onSave={handleSave}
                    onDelete={handleDelete}
                />
            )}
        </div>
    );
}
