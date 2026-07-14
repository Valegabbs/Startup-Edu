import React, { useMemo } from 'react';
import { BookOpen, Copy, ArrowRight, Clock } from 'lucide-react';
import { getDailyThemes } from '../services/themes';

interface ThemeSuggestionsProps {
  onSelectTheme: (theme: string) => void;
}

const ThemeSuggestions: React.FC<ThemeSuggestionsProps> = ({ onSelectTheme }) => {

  const dailyThemes = useMemo(() => {
    return getDailyThemes(3);
  }, []);

  return (
    <div className="w-full animate-fadeIn max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-brand-blue text-white rounded-xl">
             <BookOpen size={24} />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-brand-black dark:text-white">Temas Sugeridos</h2>
            <p className="text-gray-500 dark:text-gray-400">Sugestões diárias para você praticar</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-brand-blueLight dark:bg-brand-darkSurface px-4 py-2 rounded-full text-brand-blue text-sm font-bold">
            <Clock size={16} />
            <span>Atualiza às 10:00 (Brasília)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {dailyThemes.map((theme, idx) => (
          <div 
            key={idx}
            className="group relative bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 border border-transparent hover:border-brand-blue/20 flex flex-col justify-between h-[300px]"
          >
            <div>
                <span className="inline-block px-3 py-1 bg-brand-blue/10 text-brand-blue rounded-lg text-xs font-bold mb-4 uppercase tracking-wider">
                    Opção {idx + 1}
                </span>
                <h3 className="text-xl font-bold text-gray-800 dark:text-white leading-tight mb-4 group-hover:text-brand-blue transition-colors">
                    "{theme}"
                </h3>
            </div>
            
            <div className="mt-auto">
                <button
                    onClick={() => onSelectTheme(theme)}
                    className="w-full py-3 bg-gray-50 dark:bg-brand-darkBg group-hover:bg-brand-blue text-gray-600 dark:text-gray-300 group-hover:text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                    <span>Escrever sobre</span>
                    <ArrowRight size={18} />
                </button>
            </div>
          </div>
        ))}
      </div>
      
      {/* Fallback info */}
      <div className="mt-12 text-center">
          <p className="text-gray-400 text-sm">
            Já escreveu sobre todos? Volte amanhã para novos desafios!
          </p>
      </div>
    </div>
  );
};

export default ThemeSuggestions;