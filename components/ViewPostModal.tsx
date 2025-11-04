import React, { useEffect } from 'react';
import { PostContent } from '../types';
import { PostPreview } from './PostPreview';

interface ViewPostModalProps {
    post: PostContent;
    onClose: () => void;
    onClear: () => void;
}

export const ViewPostModal: React.FC<ViewPostModalProps> = ({ post, onClose, onClear }) => {
    
    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        document.body.style.overflow = 'hidden';

        return () => {
            window.removeEventListener('keydown', handleEsc);
            document.body.style.overflow = 'auto';
        };
    }, [onClose]);

    return (
        <div 
            className="fixed inset-0 bg-black/80 z-50 flex justify-center items-center p-4 animate-fade-in"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div 
                className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg"
                onClick={e => e.stopPropagation()} // Prevent closing when clicking inside the modal
            >
                <PostPreview content={post} onClear={onClear} />
            </div>
        </div>
    );
};
