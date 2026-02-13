// GlobalPostDrawer — Renders the PostDetailDrawer using global state
import { usePostDrawer } from '../../contexts/PostDrawerContext';
import { usePosts } from '../../hooks/usePosts';
import { PostDetailDrawer } from '../posts/PostDetailDrawer';

export function GlobalPostDrawer() {
    const { isOpen, post, initialDate, mode, close } = usePostDrawer();
    const { addPost, editPost, removePost } = usePosts();

    if (!isOpen) return null;

    return (
        <PostDetailDrawer
            open={isOpen}
            post={post}
            initialDate={initialDate}
            mode={mode}
            onClose={close}
            onSave={addPost}
            onUpdate={editPost}
            onDelete={removePost}
        />
    );
}
