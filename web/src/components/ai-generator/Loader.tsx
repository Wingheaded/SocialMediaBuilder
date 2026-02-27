
import React, { useState, useEffect } from 'react';

const messages = [
  'A criar publicações incríveis...',
  'A analisar o conteúdo...',
  'A compor a narrativa perfeita...',
  'A polir cada detalhe...',
  'Quase pronto...',
];

export const Loader: React.FC = () => {
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex((prev) => (prev + 1) % messages.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="gen-loader-card">
      <div className="gen-loader-pulse-ring" />
      <div className="gen-loader-icon">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2L12 6" />
          <path d="M12 18L12 22" />
          <path d="M4.93 4.93L7.76 7.76" />
          <path d="M16.24 16.24L19.07 19.07" />
          <path d="M2 12L6 12" />
          <path d="M18 12L22 12" />
          <path d="M4.93 19.07L7.76 16.24" />
          <path d="M16.24 7.76L19.07 4.93" />
        </svg>
      </div>
      <p className="gen-loader-message" key={msgIndex}>{messages[msgIndex]}</p>
      <div className="gen-loader-bar-track">
        <div className="gen-loader-bar-fill" />
      </div>
    </div>
  );
};
