import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from '../lib/firebase';
import type {
    CreateWorkspaceInput,
    CreateWorkspaceResult,
    DeleteWorkspaceInput,
    DeleteWorkspaceResult,
} from '../types';

function normalizeSlug(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);
}

function normalizeWorkspaceInput(input: CreateWorkspaceInput): CreateWorkspaceInput {
    return {
        name: input.name.trim(),
        slug: input.slug ? normalizeSlug(input.slug) : undefined,
        logo: input.logo?.trim() || undefined,
        timezone: input.timezone?.trim() || undefined,
        ownerEmail: input.ownerEmail?.trim().toLowerCase() || undefined,
    };
}

export function validateWorkspaceInput(input: CreateWorkspaceInput): string[] {
    const errors: string[] = [];

    if (!input.name || input.name.trim().length < 2) {
        errors.push('Workspace name must have at least 2 characters.');
    }

    if (!input.slug || input.slug.length < 2) {
        errors.push('Workspace slug must have at least 2 characters.');
    } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
        errors.push('Workspace slug must use lowercase letters, numbers, and hyphens only.');
    }

    if (input.ownerEmail) {
        const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.ownerEmail);
        if (!isValidEmail) {
            errors.push('Owner email is invalid.');
        }
    }

    return errors;
}

// Phase 1B contract: workspace provisioning must happen in a trusted backend path.
// This callable should be implemented in Phase 1C and protected by super_admin checks.
export async function createWorkspace(input: CreateWorkspaceInput): Promise<CreateWorkspaceResult> {
    const normalized = normalizeWorkspaceInput(input);
    const errors = validateWorkspaceInput(normalized);

    if (errors.length > 0) {
        throw new Error(errors.join(' '));
    }

    const functions = getFunctions(app);
    const createWorkspaceFn = httpsCallable<CreateWorkspaceInput, CreateWorkspaceResult>(functions, 'createWorkspace');
    const response = await createWorkspaceFn(normalized);
    return response.data;
}

export async function deleteWorkspace(input: DeleteWorkspaceInput): Promise<DeleteWorkspaceResult> {
    const workspaceId = input.workspaceId?.trim();
    if (!workspaceId) {
        throw new Error('Workspace ID is required.');
    }

    const functions = getFunctions(app);
    const deleteWorkspaceFn = httpsCallable<DeleteWorkspaceInput, DeleteWorkspaceResult>(functions, 'deleteWorkspace');
    const response = await deleteWorkspaceFn({ workspaceId });
    return response.data;
}
