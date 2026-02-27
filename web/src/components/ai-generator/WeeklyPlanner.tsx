
import React from 'react';
import type { PostContent } from './types';
import { DailyPostCard } from './DailyPostCard';
import { CalendarIcon } from './icons';

interface WeeklyPlannerProps {
  posts: (PostContent | null)[];
  plannerLoading: boolean[];
  isGeneratingWeek: boolean;
  onGenerateWeek: () => void;
  onRegenerateDay: (index: number) => void;
  onClearDay: (index: number) => void;
  onViewPost: (post: PostContent) => void;
  generateImage: boolean;
  onToggleGenerateImage: (checked: boolean) => void;
}

const weekDays = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];

export const WeeklyPlanner: React.FC<WeeklyPlannerProps> = ({
  posts,
  plannerLoading,
  isGeneratingWeek,
  onGenerateWeek,
  onRegenerateDay,
  onClearDay,
  onViewPost,
  generateImage,
  onToggleGenerateImage,
}) => {
  const isPlannerEmpty = posts.every(p => p === null);

  return (
    <div className="animate-fade-in">
      <div className="gen-goal-section" style={{ marginBottom: '1.5rem' }}>
        <label htmlFor="generate-image-checkbox-planner" className="gen-generate-img-check">
          <input
            id="generate-image-checkbox-planner"
            type="checkbox"
            checked={generateImage}
            onChange={(e) => onToggleGenerateImage(e.target.checked)}
          />
          <span>Adicionar imagens de capa</span>
        </label>
        <p style={{ fontSize: '.75rem', color: '#6b7280' }}>O plano semanal gera publicações apenas para o LinkedIn.</p>
      </div>

      {isPlannerEmpty && !isGeneratingWeek && (
        <div className="gen-card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e5e7eb' }}>Planeie a sua semana de conteúdo</h2>
          <p style={{ color: '#9ca3af', marginTop: '.5rem', marginBottom: '1.5rem', maxWidth: '40rem', marginLeft: 'auto', marginRight: 'auto' }}>
            Gere 5 publicações de LinkedIn de uma só vez, cada uma baseada numa fonte de inspiração diferente para garantir uma semana de conteúdo variado e relevante.
          </p>
          <button
            onClick={onGenerateWeek}
            disabled={isGeneratingWeek}
            className="gen-btn gen-btn--primary"
            style={{ width: 'auto', display: 'inline-flex' }}
          >
            <CalendarIcon />
            {isGeneratingWeek ? 'A gerar...' : 'Gerar Plano Semanal'}
          </button>
        </div>
      )}

      <div className="gen-planner-grid">
        {weekDays.map((day, index) => (
          <DailyPostCard
            key={day}
            day={day}
            post={posts[index]}
            isLoading={plannerLoading[index]}
            onView={() => posts[index] && onViewPost(posts[index]!)}
            onRegenerate={() => onRegenerateDay(index)}
            onClear={() => onClearDay(index)}
            isPlannerEmpty={isPlannerEmpty}
          />
        ))}
      </div>

      {!isPlannerEmpty && (
        <div className="gen-save-all" style={{ marginTop: '2rem' }}>
          <button
            onClick={onGenerateWeek}
            disabled={isGeneratingWeek}
            className="gen-btn gen-btn--outline"
            style={{ width: 'auto' }}
          >
            <CalendarIcon />
            {isGeneratingWeek ? 'A gerar...' : 'Gerar Novo Plano'}
          </button>
        </div>
      )}
    </div>
  );
};
