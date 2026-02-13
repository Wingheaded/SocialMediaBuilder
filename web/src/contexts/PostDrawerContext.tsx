// PostDrawerContext — Global state for the post detail drawer
import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Post } from '../types';

interface PostDrawerContextType {
    isOpen: boolean;
    post: Post | null;
    initialDate: Date | null;
    mode: 'create' | 'edit' | 'view';
    openCreate: (date?: Date) => void;
    openEdit: (post: Post) => void;
    openView: (post: Post) => void;
    close: () => void;
}

const PostDrawerContext = createContext<PostDrawerContextType | undefined>(undefined);

export function PostDrawerProvider({ children }: { children: ReactNode }) {
    const [isOpen, setIsOpen] = useState(false);
    const [post, setPost] = useState<Post | null>(null);
    const [initialDate, setInitialDate] = useState<Date | null>(null);
    const [mode, setMode] = useState<'create' | 'edit' | 'view'>('create');

    const openCreate = (date?: Date) => {
        setPost(null);
        setInitialDate(date || new Date());
        setMode('create');
        setIsOpen(true);
    };

    const openEdit = (post: Post) => {
        setPost(post);
        setInitialDate(null);
        setMode('edit');
        setIsOpen(true);
    };

    const openView = (post: Post) => {
        setPost(post);
        setInitialDate(null);
        setMode('view');
        setIsOpen(true);
    };

    const close = () => {
        setIsOpen(false);
        setPost(null);
        setInitialDate(null);
    };

    return (
        <PostDrawerContext.Provider value={{ isOpen, post, initialDate, mode, openCreate, openEdit, openView, close }}>
            {children}
        </PostDrawerContext.Provider>
    );
}

export function usePostDrawer() {
    const context = useContext(PostDrawerContext);
    if (context === undefined) {
        throw new Error('usePostDrawer must be used within a PostDrawerProvider');
    }
    return context;
}
