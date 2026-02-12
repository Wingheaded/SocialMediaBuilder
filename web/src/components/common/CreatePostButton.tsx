// CreatePostButton — Trigger for new post
import { usePostDrawer } from '../../contexts/PostDrawerContext';
import './CreatePostButton.css';

interface CreatePostButtonProps {
    collapsed?: boolean;
}

export function CreatePostButton({ collapsed }: CreatePostButtonProps) {
    const { openCreate } = usePostDrawer();

    return (
        <button
            className={`create-post-btn ${collapsed ? 'create-post-btn--collapsed' : ''}`}
            onClick={() => openCreate()}
            title="Create new post"
        >
            <span className="create-icon">+</span>
            {!collapsed && <span className="create-label">Create Post</span>}
        </button>
    );
}
