import React from 'react';
import { Tab } from '../types';
import Logo from './Logo';

interface FooterProps {
  onNavigate: (tab: Tab, slug?: string) => void;
  isDarkMode: boolean;
}

const Footer: React.FC<FooterProps> = ({ onNavigate, isDarkMode }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white dark:bg-brand-darkSurface border-t border-gray-100 dark:border-brand-darkBorder transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
        
        {/* Upper Brand & Description block */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 border-b border-gray-50 dark:border-brand-darkBorder pb-6 text-center md:text-left">
          <div className="flex items-center gap-3">
            <Logo 
              src={isDarkMode 
                ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" 
                : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"
              }
              className="h-8 w-auto object-contain"
            />
            <span className="font-bold text-lg tracking-tight text-brand-black dark:text-white">Donome</span>
          </div>
          <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 max-w-xl leading-relaxed">
            O <strong className="font-semibold text-brand-black dark:text-white">Donome</strong> é uma plataforma pedagógica inovadora focada na democratização da educação. Oferecemos correções precisas de redação modelo ENEM e suporte didático 24 horas para sanar dúvidas nas diversas áreas do conhecimento de forma 100% gratuita, simples e interativa.
          </p>
        </div>

        {/* Lower Legal & Copyright Links */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
            &copy; {currentYear} Donome. Todos os direitos reservados.
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-xs">
            <button 
              onClick={() => onNavigate(Tab.POLITICA_PRIVACIDADE)} 
              className="text-gray-400 hover:text-brand-primary transition-colors font-semibold"
            >
              Política de Privacidade
            </button>
            <button 
              onClick={() => onNavigate(Tab.TERMOS_USO)} 
              className="text-gray-400 hover:text-brand-primary transition-colors font-semibold"
            >
              Termos de Uso
            </button>
            <span className="text-gray-300 dark:text-gray-700">|</span>
            <span className="text-gray-400 font-semibold cursor-default">LGPD Conforme</span>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
