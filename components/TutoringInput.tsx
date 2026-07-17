import React, { useState, useRef, useEffect } from 'react';
import { Camera, Send, Loader2, Sparkles, Upload, ArrowLeft, FileText, CheckCircle2 } from 'lucide-react';
import { EssaySubmission, KnowledgeArea } from '../types';
import { getRandomTheme } from '../services/themes';

interface TutoringInputProps {
  onSubmit: (submission: EssaySubmission) => Promise<void>;
  isSubmitting: boolean;
  topic: string;
  setTopic: (topic: string) => void;
  area: KnowledgeArea;
  subject: string;
  onBack: () => void;
  headerImage?: string;
  isDarkMode?: boolean;
}

const TutoringInput: React.FC<TutoringInputProps> = ({ 
  onSubmit, 
  isSubmitting, 
  topic, 
  setTopic,
  area,
  subject,
  onBack,
  headerImage,
  isDarkMode = true
}) => {
  const [content, setContent] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [responseLength, setResponseLength] = useState<'short' | 'long'>('long');
  const [isGeneratingTopic, setIsGeneratingTopic] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isRedacao = area === KnowledgeArea.REDACAO;

  const handleSubmit = () => {
    if (!topic.trim()) {
      alert(isRedacao ? "Por favor, defina o tema da sua redação." : "Por favor, defina o assunto de sua dúvida.");
      return;
    }
    if (!content.trim() && !file) {
      alert(isRedacao ? "Por favor, escreva sua redação ou envie uma foto." : "Por favor, descreva sua dúvida ou envie uma foto do exercício.");
      return;
    }
    
    onSubmit({ topic, content, file, responseLength });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleAiTopic = () => {
    setIsGeneratingTopic(true);
    setTimeout(() => {
      let newTopic = getRandomTheme();
      let attempts = 0;
      while (newTopic === topic && attempts < 10) {
        newTopic = getRandomTheme();
        attempts++;
      }
      setTopic(newTopic);
      setIsGeneratingTopic(false);
    }, 300);
  };

  return (
    <div className="w-full max-w-3xl mx-auto flex flex-col gap-6 animate-fadeIn" id="single-page-form-wrapper">
      
      {/* Back Button & Header */}
      <div className="flex flex-col gap-4">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-brand-primary transition-colors group w-fit"
          id="single-page-back-btn"
        >
          <div className="p-2 rounded-full bg-gray-100 dark:bg-brand-darkBorder group-hover:bg-brand-primary/10 transition-colors">
            <ArrowLeft size={16} />
          </div>
          <span className="font-semibold text-xs uppercase tracking-wider">
            Voltar para as matérias
          </span>
        </button>
        
        <header className="flex items-center gap-4">
          {headerImage && (
            <div className="w-12 h-12 md:w-16 md:h-16 shrink-0">
              <img 
                src={headerImage} 
                alt={subject} 
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-sans text-brand-black dark:text-white leading-tight">
              {isRedacao ? 'Redação ENEM' : `Tutoria de ${subject}`}
            </h1>
            <p className="text-gray-500 dark:text-gray-400 font-medium text-xs md:text-sm mt-0.5">
              {isRedacao 
                ? 'Preencha o tema e envie o seu rascunho de texto para correção imediata baseada nas 5 competências do ENEM.' 
                : 'Tire suas dúvidas conceitual-estruturais de forma rápida, didática e explicativa.'}
            </p>
          </div>
        </header>
      </div>

      {/* Unified Single-Page Form */}
      <div className="bg-white dark:bg-brand-darkSurface border border-gray-200 dark:border-brand-darkBorder rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
        
        {/* TOPIC / ASUNTO FIELD */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
            {isRedacao ? '1. Tema da Redação' : '1. Assunto ou Tópico da Dúvida'}
          </label>
          <div className="relative group">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={isRedacao ? "Ex: Caminhos para combater a intolerância religiosa no Brasil..." : `Ex: Dúvida de ${subject} sobre fórmulas, conceitos...`}
              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder focus:border-brand-primary/40 rounded-2xl px-5 py-4 text-sm md:text-base font-semibold outline-none transition-all placeholder:text-gray-400 dark:placeholder:text-gray-600 text-gray-800 dark:text-white pr-14"
            />
            {isRedacao && (
              <button 
                type="button"
                onClick={handleAiTopic}
                disabled={isGeneratingTopic}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white dark:bg-brand-darkBorder hover:bg-brand-primary text-gray-600 dark:text-gray-300 hover:text-white p-2 rounded-full transition-all z-10 border border-gray-200 dark:border-transparent active:scale-95 flex items-center justify-center"
                title="Sugerir tema com IA"
              >
                {isGeneratingTopic ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <img 
                    src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
                    alt="Logo AI" 
                    className="w-4 h-4 object-contain"
                    referrerPolicy="no-referrer"
                  />
                )}
              </button>
            )}
          </div>
        </div>

        {/* DETAILED CONTENT TEXTAREA */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
              {isRedacao ? '2. Escreva sua Redação' : '2. Detalhe sua Pergunta'}
            </label>
            
            {/* Short/Long response toggle (only for tutoring) */}
            {!isRedacao && (
              <div className="flex bg-gray-50 dark:bg-brand-darkBg p-1 rounded-xl border border-gray-200 dark:border-brand-darkBorder/40">
                <button
                  type="button"
                  onClick={() => setResponseLength('short')}
                  className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                    responseLength === 'short' 
                      ? 'bg-white dark:bg-brand-darkSurface text-brand-primary shadow-sm' 
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                  }`}
                >
                  Resposta Curta
                </button>
                <button
                  type="button"
                  onClick={() => setResponseLength('long')}
                  className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
                    responseLength === 'long' 
                      ? 'bg-white dark:bg-brand-darkSurface text-brand-primary shadow-sm' 
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
                  }`}
                >
                  Resposta Longa
                </button>
              </div>
            )}
          </div>

          <div className="relative min-h-[250px] rounded-2xl border border-gray-200 dark:border-brand-darkBorder bg-gray-50 dark:bg-brand-darkBg overflow-hidden">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={isRedacao 
                ? "Digite sua redação completa aqui..." 
                : "Descreva sua dúvida acadêmica aqui, cole um exercício ou escreva as fórmulas que você não entendeu..."}
              className="w-full min-h-[250px] p-5 text-sm md:text-base leading-relaxed outline-none resize-none placeholder:text-gray-400 dark:placeholder:text-gray-650 text-gray-800 dark:text-gray-100 bg-transparent font-medium"
            />
            
            {/* File attachment preview */}
            {file && (
              <div className="absolute bottom-3 left-3 right-3 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary p-3 rounded-xl flex items-center justify-between z-10 shadow-sm animate-fadeIn">
                <span className="text-xs font-bold truncate flex items-center gap-2 max-w-[80%]">
                  <Upload size={14} /> Anexo: {file.name}
                </span>
                <button 
                  type="button"
                  onClick={() => setFile(null)}
                  className="text-[10px] font-black hover:underline uppercase text-red-500 hover:text-red-600 px-2"
                >
                  Remover
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ACTIONS & SEND BUTTON */}
        <div className="pt-4 border-t border-gray-200 dark:border-brand-darkBorder/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*,.pdf,.doc,.docx"
            onChange={handleFileChange}
          />

          <button 
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-gray-50 dark:bg-brand-darkBg hover:bg-gray-100 dark:hover:bg-brand-darkBorder text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-brand-darkBorder p-3.5 rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 text-xs uppercase font-bold tracking-wider"
          >
            <Camera size={18} className="text-brand-primary" />
            {file ? 'Alterar foto/documento' : 'Anexar escrita manual / foto'}
          </button>

          <button 
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || (!content.trim() && !file) || !topic.trim()}
            className="bg-brand-primary hover:bg-brand-primaryHover text-white px-8 py-3.5 rounded-2xl font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Enviando...</span>
              </>
            ) : (
              <>
                <span>{isRedacao ? 'Solicitar Correção de Redação' : 'Enviar Dúvida de Tutoria'}</span>
                <Send size={16} />
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

export default TutoringInput;
