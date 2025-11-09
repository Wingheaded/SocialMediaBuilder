
import React, { useEffect, useCallback } from 'react';
import { PostContent } from '../types';
import { PostPreview } from './PostPreview';
import { DownloadIcon, TrashIcon } from './icons';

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

    const handleSaveImage = useCallback(() => {
        if (!post.imageUrl) return;
        const link = document.createElement('a');
        link.href = post.imageUrl;
        link.download = 'post-image.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [post.imageUrl]);

    const platformContent = post.platforms[post.platform];

    return (
        <div 
            className="fixed inset-0 bg-black/80 z-50 flex justify-center items-center p-4 animate-fade-in"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div 
                className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-[var(--card-background-color)] border border-gray-800 shadow-xl"
                onClick={e => e.stopPropagation()}
            >
                {post.imageUrl && (
                    <div className="relative">
                        <img src={post.imageUrl} alt="Imagem de capa da publicação" className="w-full max-h-80 object-cover" />
                    </div>
                )}
                <div className="p-4 flex items-center justify-between border-b border-gray-800 bg-gray-900/50">
                    <h3 className="font-bold text-lg text-white">Visualizar Publicação</h3>
                    <div className="flex gap-2">
                        {post.imageUrl && (
                            <button
                                onClick={handleSaveImage}
                                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md transition-colors bg-gray-700 text-gray-200 hover:bg-gray-600"
                                aria-label="Guardar Imagem"
                            >
                                <DownloadIcon className="w-4 h-4" />
                                <span className="hidden sm:inline">Guardar Imagem</span>
                            </button>
                        )}
                        <button
                            onClick={onClear}
                            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md transition-colors bg-gray-700 text-gray-200 hover:bg-gray-600"
                            aria-label="Limpar Publicação"
                        >
                            <TrashIcon className="w-4 h-4" />
                            <span className="hidden sm:inline">Limpar</span>
                        </button>
                    </div>
                </div>

                {platformContent ? (
                     <PostPreview platform={post.platform} content={platformContent} />
                ) : (
                    <div className="p-6 text-center text-gray-400">
                        <p>Conteúdo da publicação não encontrado.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
