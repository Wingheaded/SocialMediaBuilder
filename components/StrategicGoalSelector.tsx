
import React, { useState } from 'react';
import { StrategicGoal } from '../types';
import { LightbulbIcon, MegaphoneIcon, TargetIcon, ChatBubbleIcon, GlobeIcon } from './icons';

interface StrategicGoalSelectorProps {
  selectedGoal: StrategicGoal;
  onGoalChange: (goal: StrategicGoal) => void;
}

const goalDetails: Record<StrategicGoal, { name: string; icon: React.ReactNode; description: string; }> = {
  onlinePresence: { name: 'Presença', icon: <GlobeIcon />, description: 'Manter uma presença online consistente. Foco em conteúdo relevante e autêntico para o dia-a-dia, sem um objetivo de marketing específico.' },
  thoughtLeadership: { name: 'Autoridade', icon: <LightbulbIcon />, description: 'Estabelecer credibilidade e educar. Foco em insights profundos e análise especializada.' },
  brandAwareness: { name: 'Notoriedade', icon: <MegaphoneIcon />, description: 'Aumentar a visibilidade da marca. Foco em storytelling e em criar uma conexão humana.' },
  leadGeneration: { name: 'Gerar Leads', icon: <TargetIcon />, description: 'Incentivar uma ação específica. Foco num Call-to-Action claro para capturar leads.' },
  communityEngagement: { name: 'Comunidade', icon: <ChatBubbleIcon />, description: 'Iniciar conversas e maximizar o engagement. Foco em perguntas abertas e interação.' },
};

const goalOrder: StrategicGoal[] = ['onlinePresence', 'thoughtLeadership', 'brandAwareness', 'leadGeneration', 'communityEngagement'];

export const StrategicGoalSelector: React.FC<StrategicGoalSelectorProps> = ({ selectedGoal, onGoalChange }) => {
  const [hoveredGoal, setHoveredGoal] = useState<StrategicGoal | null>(null);

  return (
    <div className="flex flex-col items-center mb-6 animate-fade-in">
        <label className="text-sm font-semibold text-gray-400 mb-2">Qual é o objetivo da publicação?</label>
        <div className="bg-[var(--card-background-color)] p-1 rounded-full flex flex-wrap items-center justify-center border border-gray-800">
            {goalOrder.map(goal => (
            <div 
              key={goal}
              className="relative"
              onMouseEnter={() => setHoveredGoal(goal)}
              onMouseLeave={() => setHoveredGoal(null)}
            >
              <button
                  onClick={() => onGoalChange(goal)}
                  className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center gap-2 transition-colors ${selectedGoal === goal ? 'bg-[var(--primary-color)] text-black' : 'text-gray-400 hover:bg-gray-700/50'}`}
              >
                  {React.cloneElement(goalDetails[goal].icon as React.ReactElement<any>, { className: 'w-5 h-5' })}
                  <span className="hidden sm:inline">{goalDetails[goal].name}</span>
              </button>
              {hoveredGoal === goal && (
                <div className="absolute bottom-full mb-2 w-64 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs rounded-lg p-3 shadow-lg border border-gray-700 z-10 pointer-events-none animate-fade-in">
                  <h4 className="font-bold text-sm text-[var(--primary-color)] mb-1">{goalDetails[goal].name}</h4>
                  <p className="text-gray-300">{goalDetails[goal].description}</p>
                </div>
              )}
            </div>
            ))}
        </div>
    </div>
  );
};
