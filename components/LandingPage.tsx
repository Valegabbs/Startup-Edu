import React from 'react';
import { Tab } from '../types';
import { Sparkles, GraduationCap, CheckCircle2, ArrowRight, ShieldCheck, FileText, Heart, TrendingUp } from 'lucide-react';

interface LandingPageProps {
  onEnterApp: () => void;
  onNavigate: (tab: Tab, slug?: string) => void;
  isDarkMode?: boolean;
}

const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp, onNavigate, isDarkMode = true }) => {
  return (
    <article className="animate-fadeIn w-full max-w-4xl mx-auto py-6 space-y-12">
      
      {/* 1. HERO BANNER: Clean, minimalist, and highly welcoming */}
      <section className="bg-white dark:bg-brand-darkSurface px-6 py-12 md:py-16 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder relative overflow-hidden transition-colors duration-300">
        
        {/* Subtle decorative background light */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand-primary/10 rounded-full blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/5 rounded-full blur-[80px] pointer-events-none" />

        <div className="max-w-3xl mx-auto text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-primary/10 rounded-full text-brand-primary text-[10px] font-bold uppercase tracking-wider">
            <img 
              src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
              alt="Donome Logo" 
              className="w-3.5 h-3.5 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span>Educação Gratuita e Acessível</span>
          </div>

          <h1 className="text-3xl md:text-5xl font-black text-brand-black dark:text-white leading-[1.15] tracking-tight">
            Seu tutor de <span className="text-brand-primary">Redação do ENEM</span> e plantão de dúvidas 24 horas
          </h1>
          
          <p className="text-sm md:text-base text-gray-500 dark:text-gray-400 max-w-xl mx-auto leading-relaxed font-semibold">
            Pratique sua escrita e tire dúvidas conceituais das matérias escolares sem complicação. Nosso sistema analisa seu texto de forma didática e explica conceitos complexos usando analogias simples.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={onEnterApp}
              className="w-full sm:w-auto px-8 py-4 bg-brand-primary text-[var(--brand-primary-foreground,#FFFFFF)] font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-brand-primaryHover transition-all shadow-lg shadow-brand-primary/15 hover:scale-102 active:scale-98 cursor-pointer text-sm uppercase tracking-wider"
            >
              Começar a Estudar Grátis
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Quick Stats Badges */}
          <div className="pt-8 grid grid-cols-3 gap-4 border-t border-gray-200 dark:border-brand-darkBorder/60 max-w-xl mx-auto text-center">
            <div>
              <p className="text-lg md:text-xl font-black text-brand-black dark:text-white">100%</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Gratuito</p>
            </div>
            <div>
              <p className="text-lg md:text-xl font-black text-brand-black dark:text-white">Imediato</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Sem Filas</p>
            </div>
            <div>
              <p className="text-lg md:text-xl font-black text-brand-black dark:text-white">Personalizado</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Para Você</p>
            </div>
          </div>

        </div>
      </section>

      {/* 2. HOW IT WORKS: Simple, intuitive features */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-xl md:text-2xl font-black text-brand-black dark:text-white tracking-tight">
            Como Funciona o Donome?
          </h2>
          <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
            Tudo o que você precisa para alavancar seus estudos em um só lugar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Redação */}
          <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-2xl border border-gray-200 dark:border-brand-darkBorder shadow-sm hover:border-brand-primary/40 dark:hover:border-brand-primary/40 hover:-translate-y-1 hover:shadow-md transition-all duration-300 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary flex items-center justify-center">
              <FileText size={20} />
            </div>
            <h3 className="font-bold text-sm md:text-base text-brand-black dark:text-white">Correção de Redação</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-semibold">
              Escreva ou envie uma foto do seu texto. Receba na hora uma nota detalhada de acordo com as 5 competências oficiais do ENEM, acompanhada de sugestões práticas de aprimoramento.
            </p>
          </div>

          {/* Card 2: Tutoria */}
          <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-2xl border border-gray-200 dark:border-brand-darkBorder shadow-sm hover:border-brand-primary/40 dark:hover:border-brand-primary/40 hover:-translate-y-1 hover:shadow-md transition-all duration-300 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary flex items-center justify-center">
              <GraduationCap size={20} />
            </div>
            <h3 className="font-bold text-sm md:text-base text-brand-black dark:text-white">Plantão de Dúvidas 24h</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-semibold">
              Tem dúvidas em Matemática, Biologia ou qualquer outra matéria? Selecione a área desejada e descreva sua pergunta para receber explicações ilustradas por analogias fáceis de assimilar.
            </p>
          </div>

          {/* Card 3: Acompanhamento & Evolução */}
          <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-2xl border border-gray-200 dark:border-brand-darkBorder shadow-sm hover:border-brand-primary/40 dark:hover:border-brand-primary/40 hover:-translate-y-1 hover:shadow-md transition-all duration-300 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary flex items-center justify-center">
              <TrendingUp size={20} />
            </div>
            <h3 className="font-bold text-sm md:text-base text-brand-black dark:text-white">Aprimoramento e Evolução</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-semibold">
              Todo o seu histórico de redações e dúvidas resolvidas fica salvo com total segurança. Acompanhe gráficos de desempenho, recorde explicações anteriores e veja todo o seu crescimento ao longo do tempo.
            </p>
          </div>

        </div>
      </section>

      {/* Simple navigation alignment */}
      <div className="pt-6 border-t border-gray-200 dark:border-brand-darkBorder/40 flex items-center justify-center gap-6">
        <button 
          onClick={() => onNavigate(Tab.POLITICA_PRIVACIDADE)} 
          className="text-xs text-gray-400 hover:text-brand-primary transition-colors font-bold"
        >
          Política de Privacidade
        </button>
        <span className="text-gray-200 dark:text-gray-850">•</span>
        <button 
          onClick={() => onNavigate(Tab.TERMOS_USO)} 
          className="text-xs text-gray-400 hover:text-brand-primary transition-colors font-bold"
        >
          Termos de Uso
        </button>
      </div>

    </article>
  );
};

export default LandingPage;
