import React, { useEffect, useState } from 'react';
import { KnowledgeArea } from '../types';

interface LoadingPageProps {
  isDarkMode: boolean;
  area?: KnowledgeArea;
  subject?: string;
}

const LoadingPage: React.FC<LoadingPageProps> = ({ isDarkMode, area, subject }) => {
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [fade, setFade] = useState(true);

  const steps = [
    "Analisando sua dúvida.",
    "Comparando o resultado, respostas.",
    "Pensando na melhor resposta.",
    "Caso o aluno tenha enviado uma imagem, analisando imagem.",
    "Buscando as melhores referências educacionais...",
    "Estruturando explicações didáticas..."
  ];

  useEffect(() => {
    const textInterval = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setCurrentTextIndex((prev) => (prev + 1) % steps.length);
        setFade(true);
      }, 300);
    }, 3000);

    return () => clearInterval(textInterval);
  }, []);

  const getLogoSrc = () => {
    if (area) {
      switch (area) {
        case KnowledgeArea.REDACAO:
          return "https://lh3.googleusercontent.com/d/1FMqPCpMvKJCwYtTmo3RX7oscXUk7FGOP";
        case KnowledgeArea.EXATAS:
          return "https://lh3.googleusercontent.com/d/1VTN_3-SXJ5-0npnOH1hRxyCIht5kjMMe";
        case KnowledgeArea.NATUREZA:
          return "https://lh3.googleusercontent.com/d/1Y-M7AiQU6Q2kd0wpNrt_zM4Zsu24Um1x";
        case KnowledgeArea.HUMANAS:
          return "https://lh3.googleusercontent.com/d/1enSW8IobKutaIRwIG4O0rWQGGvekyybP";
        case KnowledgeArea.LINGUAGENS:
          return "https://lh3.googleusercontent.com/d/1--LnVZ-fWXEXRtjkoXl5bpU0YMp7M9ix";
        default:
          break;
      }
    }

    return isDarkMode 
      ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" 
      : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q";
  };

  const areaColors: Record<string, string> = {
    [KnowledgeArea.REDACAO]: '#38BDF8', // Sky Blue
    [KnowledgeArea.EXATAS]: '#A855F7',  // Purple
    [KnowledgeArea.NATUREZA]: '#10B981', // Emerald
    [KnowledgeArea.HUMANAS]: '#F97316',  // Orange
    [KnowledgeArea.LINGUAGENS]: '#F43F5E' // Rose
  };

  const activeColor = area ? areaColors[area] || '#8B5CF6' : '#8B5CF6';
  const logoSrc = getLogoSrc();

  return (
    <div className="fixed inset-0 z-[200] bg-white dark:bg-brand-darkBg flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Ambient Glow */}
      <div className="absolute inset-0 opacity-10 dark:opacity-5 pointer-events-none">
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50%] h-[50%] rounded-full blur-[120px] animate-pulse" 
          style={{ backgroundColor: activeColor }}
        />
      </div>

      <div className="relative flex flex-col items-center max-w-md w-full text-center space-y-10">
        
        {/* Static Logo */}
        <div className="relative">
          <img 
            src={logoSrc} 
            alt="Donome" 
            className="h-28 md:h-32 w-auto object-contain transition-transform duration-300 hover:scale-105"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Sabre Loading Bar */}
        <div className="relative w-64 h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden border border-gray-200/40 dark:border-zinc-700/50 shadow-inner">
          {/* Sabre 1 */}
          <div 
            className="absolute top-0 bottom-0 w-1/3 blur-[1px] animate-sabre" 
            style={{
              background: `linear-gradient(to right, transparent, ${activeColor}, transparent)`,
            }}
          />
          {/* Sabre 2 */}
          <div 
            className="absolute top-0 bottom-0 w-1/3 blur-[1px] animate-sabre" 
            style={{
              background: `linear-gradient(to right, transparent, ${activeColor}, transparent)`,
              animationDelay: '0.6s'
            }}
          />
          {/* Sabre 3 */}
          <div 
            className="absolute top-0 bottom-0 w-1/3 blur-[1px] animate-sabre" 
            style={{
              background: `linear-gradient(to right, transparent, ${activeColor}, transparent)`,
              animationDelay: '1.2s'
            }}
          />
        </div>

        {/* Text Rotation Display */}
        <div className="h-16 flex items-center justify-center">
          <p className={`text-sm md:text-base font-bold text-gray-500 dark:text-gray-400 transition-all duration-300 ${
            fade ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-2 scale-95'
          }`}>
            {steps[currentTextIndex]}
          </p>
        </div>
      </div>

      <style>{`
        @keyframes sabreMove {
          0% {
            left: -40%;
          }
          100% {
            left: 110%;
          }
        }

        .animate-sabre {
          animation: sabreMove 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        }
      `}</style>
    </div>
  );
};

export default LoadingPage;
