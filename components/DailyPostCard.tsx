
import React from 'react';
import { PostContent } from '../types';
import { RefreshIcon, TrashIcon, ViewIcon } from './icons';

interface DailyPostCardProps {
    day: string;
    post: PostContent | null;
    isLoading: boolean;
    onView: () => void;
    onRegenerate: () => void;
    onClear: () => void;
    isPlannerEmpty: boolean;
}

export const DailyPostCard: React.FC<DailyPostCardProps> = ({ day, post, isLoading, onView, onRegenerate, onClear, isPlannerEmpty }) => {
    
    const Loader = () => (
        <div className="flex flex-col justify-center items-center h-full">
            <svg className="animate-spin h-8 w-8 text-[var(--primary-color)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-xs text-gray-400 mt-2">A gerar...</p>
        </div>
    );

    const EmptyState = () => (
        <div className="flex flex-col justify-center items-center h-full border-2 border-dashed border-gray-700 rounded-lg p-4 text-center">
            <p className="text-gray-600 text-sm">{day}</p>
            {!isPlannerEmpty && (
                <button 
                    onClick={onRegenerate}
                    className="mt-4 w-full text-center py-2 px-4 bg-gray-700 text-gray-200 text-sm font-bold rounded-md hover:bg-gray-600 flex items-center justify-center gap-2"
                >
                    <RefreshIcon className="w-4 h-4" /> Gerar
                </button>
            )}
        </div>
    );
    
    const ContentState = () => {
        // The planner defaults to showing LinkedIn content.
        const linkedInPost = post?.platforms?.linkedin as string | undefined;

        return (
            <div className="flex flex-col h-full group">
                <div className="relative h-32 w-full overflow-hidden rounded-t-lg bg-gray-800">
                    {post?.imageUrl ? (
                        <img src={post.imageUrl} alt="Post image" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                    ) : (
                        <div className="h-full w-full bg-gradient-to-tr from-gray-700 to-gray-800"></div>
                    )}
                     <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-all duration-300"></div>
                </div>
                <div className="p-3 flex-grow flex flex-col justify-between">
                    <div>
                        <p className="text-gray-400 text-xs font-semibold uppercase">{post?.source?.category || 'Post'}</p>
                        <p className="text-gray-300 text-sm mt-1 line-clamp-3">
                            {linkedInPost || 'Conteúdo não disponível.'}
                        </p>
                    </div>
                     <div className="mt-2 text-xs text-gray-500 truncate">
                        Fonte: {post?.source?.publication || 'N/A'}
                    </div>
                </div>
                {/* Hover Actions */}
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-4 gap-2">
                    <button onClick={onView} className="w-full text-center py-2 px-4 bg-[var(--primary-color)] text-black text-sm font-bold rounded-md hover:bg-opacity-90 flex items-center justify-center gap-2">
                        <ViewIcon /> Ver Detalhes
                    </button>
                    <div className="flex w-full gap-2">
                        <button onClick={onRegenerate} className="w-full text-center py-2 px-4 bg-gray-700 text-gray-200 text-sm font-bold rounded-md hover:bg-gray-600 flex items-center justify-center gap-2">
                            <RefreshIcon className="w-4 h-4" /> Regenerar
                        </button>
                        <button onClick={onClear} className="w-full text-center py-2 px-4 bg-gray-700 text-gray-200 text-sm font-bold rounded-md hover:bg-gray-600 flex items-center justify-center gap-2">
                            <TrashIcon className="w-4 h-4" /> Limpar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[var(--card-background-color)] rounded-lg border border-gray-800 h-64 relative overflow-hidden transition-all duration-300">
           <div className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded-full z-10">{day}</div>
            {isLoading ? <Loader /> : (post ? <ContentState /> : <EmptyState />)}
        </div>
    );
};
