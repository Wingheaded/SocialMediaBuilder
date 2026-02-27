
import React, { useState } from 'react';
import type { StrategicGoal } from './types';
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
    <div className="gen-goal-section animate-fade-in">
      <label>Qual é o objetivo da publicação?</label>
      <div className="gen-pill-group">
        {goalOrder.map(goal => (
          <div
            key={goal}
            className="gen-goal-wrapper"
            onMouseEnter={() => setHoveredGoal(goal)}
            onMouseLeave={() => setHoveredGoal(null)}
          >
            <button
              onClick={() => onGoalChange(goal)}
              className={`gen-pill ${selectedGoal === goal ? 'gen-pill--active' : ''}`}
            >
              {goalDetails[goal].icon}
              <span>{goalDetails[goal].name}</span>
            </button>
            {hoveredGoal === goal && (
              <div className="gen-goal-tooltip">
                <h4>{goalDetails[goal].name}</h4>
                <p>{goalDetails[goal].description}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
