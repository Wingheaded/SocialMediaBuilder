
import React from 'react';
import { PostContent } from '../types';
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
    <div className="w-full animate-fade-in">
        <div className="flex flex-col items-center justify-center mb-6 gap-2">
            <label htmlFor="generate-image-checkbox-planner" className="flex items-center cursor-pointer text-sm text-gray-400 hover:text-gray-300 transition-colors">
                <input
                    id="generate-image-checkbox-planner"
                    type="checkbox"
                    checked={generateImage}
                    onChange={(e) => onToggleGenerateImage(e.target.checked)}
                    className="w-4 h-4 bg-gray-700 border-gray-600 rounded text-[var(--primary-color)] focus:ring-[var(--primary-color)] focus:ring-2"
                />
                <span className="ml-3">Adicionar imagens de capa</span>
            </label>
            <p className="text-xs text-gray-500">O plano semanal gera publicações apenas para o LinkedIn.</p>
        </div>

      {isPlannerEmpty && !isGeneratingWeek && (
        <div className="text-center py-10 px-4 bg-[var(--card-background-color)] rounded-lg border border-gray-800">
          <h2 className="text-2xl font-bold text-gray-200 font-serif-display">Planeie a sua semana de conteúdo</h2>
          <p className="text-gray-400 mt-2 mb-6 max-w-2xl mx-auto">
            Gere 5 publicações de LinkedIn de uma só vez, cada uma baseada numa fonte de inspiração diferente para garantir uma semana de conteúdo variado e relevante.
          </p>
          <button
              onClick={onGenerateWeek}
              disabled={isGeneratingWeek}
              className="inline-flex items-center gap-3 bg-[var(--primary-color)] text-black font-bold py-3 px-6 rounded-md hover:bg-opacity-90 transition-opacity disabled:bg-opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--card-background-color)] focus:ring-[var(--primary-color)]"
          >
              <CalendarIcon className="w-5 h-5"/>
              {isGeneratingWeek ? 'A gerar...' : 'Gerar Plano Semanal'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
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
         <div className="text-center mt-8">
            <button
                onClick={onGenerateWeek}
                disabled={isGeneratingWeek}
                className="inline-flex items-center gap-3 border border-[var(--primary-color)] text-[var(--primary-color)] font-bold py-3 px-6 rounded-md hover:bg-[var(--primary-color)] hover:text-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--card-background-color)] focus:ring-[var(--primary-color)]"
            >
                <CalendarIcon className="w-5 h-5"/>
                {isGeneratingWeek ? 'A gerar...' : 'Gerar Novo Plano'}
            </button>
         </div>
       )}
    </div>
  );
};
