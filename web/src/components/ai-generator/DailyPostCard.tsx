
import React from 'react';
import type { PostContent } from './types';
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
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <svg className="animate-pulse" style={{ width: '2rem', height: '2rem', color: 'var(--primary-color)' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle style={{ opacity: .25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path style={{ opacity: .75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p style={{ fontSize: '.75rem', color: '#9ca3af', marginTop: '.5rem' }}>A gerar...</p>
        </div>
    );

    const EmptyState = () => (
        <div className="gen-day-empty" style={{ border: '2px dashed rgba(255,255,255,.12)', borderRadius: '.5rem', padding: '1rem', flexDirection: 'column' }}>
            <p style={{ color: '#4b5563', fontSize: '.8rem' }}>{day}</p>
            {!isPlannerEmpty && (
                <button
                    onClick={onRegenerate}
                    className="gen-btn gen-btn--secondary gen-btn--sm"
                    style={{ marginTop: '.75rem' }}
                >
                    <RefreshIcon /> Gerar
                </button>
            )}
        </div>
    );

    const ContentState = () => {
        const linkedInPost = post?.platforms?.linkedin as string | undefined;

        return (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <div style={{ position: 'relative', height: '8rem', width: '100%', overflow: 'hidden', borderRadius: '.5rem .5rem 0 0', background: '#1f2937' }}>
                    {post?.imageUrl ? (
                        <img src={post.imageUrl} alt="Post image" style={{ height: '100%', width: '100%', objectFit: 'cover' }} />
                    ) : (
                        <div style={{ height: '100%', width: '100%', background: 'linear-gradient(135deg, #374151, #1f2937)' }}></div>
                    )}
                </div>
                <div style={{ padding: '.75rem', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                        <p style={{ color: '#9ca3af', fontSize: '.65rem', fontWeight: 600, textTransform: 'uppercase' }}>{post?.source?.category || 'Post'}</p>
                        <p className="gen-day-content" style={{ marginTop: '.25rem' }}>
                            {linkedInPost || 'Conteúdo não disponível.'}
                        </p>
                    </div>
                    <p style={{ marginTop: '.5rem', fontSize: '.7rem', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        Fonte: {post?.source?.publication || 'N/A'}
                    </p>
                </div>
                <div className="gen-day-actions">
                    <button onClick={onView} className="gen-btn gen-btn--primary gen-btn--sm"><ViewIcon /> Ver</button>
                    <button onClick={onRegenerate} className="gen-btn gen-btn--secondary gen-btn--sm"><RefreshIcon /> Regenerar</button>
                    <button onClick={onClear} className="gen-btn gen-btn--secondary gen-btn--sm"><TrashIcon /> Limpar</button>
                </div>
            </div>
        );
    }

    return (
        <div className="gen-day-card">
            <h4>{day}</h4>
            {isLoading ? <Loader /> : (post ? <ContentState /> : <EmptyState />)}
        </div>
    );
};
