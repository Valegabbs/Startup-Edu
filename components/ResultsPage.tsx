import React, { useState } from 'react';
import { 
  Award, 
  ArrowLeft, 
  CheckCircle2, 
  Target, 
  Sparkles, 
  FileText, 
  PenTool, 
  ThumbsUp, 
  Star,
  BookOpen,
  HelpCircle,
  Lightbulb,
  CornerDownRight,
  Send,
  Loader2
} from 'lucide-react';
import { HistoryItem, KnowledgeArea, EssaySubmission, ChatMessage } from '../types';
import Logo from './Logo';
import { submitResultFeedbackToFirestore, saveHistoryItemToFirestore } from '../services/firebase';

interface ResultsPageProps {
  essay: HistoryItem;
  onBack: () => void;
  onTryLongResponse?: (submission: EssaySubmission, area: KnowledgeArea, subject: string) => void;
  userUid?: string | null;
  userEmail?: string;
  userName?: string;
  isDarkMode?: boolean;
  onCloseChat?: (id: string) => void;
  onUpdateHistoryItem?: (item: HistoryItem) => void;
}

const ResultsPage: React.FC<ResultsPageProps> = ({ 
  essay, 
  onBack, 
  onTryLongResponse,
  userUid = null,
  userEmail = '',
  userName = '',
  isDarkMode = true,
  onCloseChat,
  onUpdateHistoryItem
}) => {
  if (!essay) return null;

  const isRedacao = essay.area === KnowledgeArea.REDACAO;

  // Dynamic Chat messages state
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (essay.chatMessages && essay.chatMessages.length > 0) {
      return essay.chatMessages;
    }
    if (essay.tutoring) {
      return [
        {
          id: 'initial-user',
          sender: 'user',
          text: essay.originalSubmission?.content || essay.topic
        },
        {
          id: 'initial-assistant',
          sender: 'assistant',
          text: essay.tutoring.explanation,
          keyPoints: essay.tutoring.keyPoints
        }
      ];
    }
    return [];
  });

  const [inputText, setInputText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  const handleSendChatMessage = async () => {
    if (!inputText.trim() || isSendingMessage || essay.chatClosed) return;

    const currentMsgText = inputText.trim();
    setInputText('');

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: currentMsgText
    };

    const messagesWithUser = [...messages, userMsg];
    setMessages(messagesWithUser);
    setIsSendingMessage(true);

    try {
      const historyPayload = messages.map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const response = await fetch('/api/correct-tutoring', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          topic: essay.topic,
          content: currentMsgText,
          area: essay.area,
          subject: essay.subject,
          responseLength: essay.tutoring?.responseLength || 'long',
          chatHistory: historyPayload
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMsg = 'Erro ao enviar mensagem';
        try {
          const parsed = JSON.parse(errorText);
          errorMsg = parsed.error || errorMsg;
        } catch (e) {}
        throw new Error(errorMsg);
      }

      const data = await response.json();

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: data.explanation || 'Peço desculpas, tive uma dificuldade de conexão.',
        keyPoints: data.keyPoints
      };

      const finalMessages = [...messagesWithUser, assistantMsg];
      setMessages(finalMessages);

      // Persist the updated messages history to Firestore & notify parent
      const updatedItem: HistoryItem = {
        ...essay,
        chatMessages: finalMessages
      };

      if (onUpdateHistoryItem) {
        onUpdateHistoryItem(updatedItem);
      }

      if (userUid && userUid !== 'guest') {
        saveHistoryItemToFirestore(userUid, updatedItem).catch(err => {
          console.error("Erro ao persistir mensagens no Firestore:", err);
        });
      }

    } catch (err: any) {
      console.error("Chat error:", err);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: err?.message || 'Ocorreu um erro ao processar sua dúvida. Por favor, tente enviar novamente.'
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  // Feedback rating states
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState<string>('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<boolean>(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState<boolean>(false)  // Helper colors for different KnowledgeAreas
  const areaColors: Record<KnowledgeArea, string> = {
    [KnowledgeArea.EXATAS]: 'bg-purple-600',
    [KnowledgeArea.NATUREZA]: 'bg-emerald-600',
    [KnowledgeArea.HUMANAS]: 'bg-orange-600',
    [KnowledgeArea.LINGUAGENS]: 'bg-rose-600',
    [KnowledgeArea.REDACAO]: 'bg-brand-primary',
    [KnowledgeArea.BASIC]: 'bg-gray-600',
  };

  const areaTextColors: Record<KnowledgeArea, string> = {
    [KnowledgeArea.EXATAS]: 'text-purple-600 dark:text-purple-400',
    [KnowledgeArea.NATUREZA]: 'text-emerald-600 dark:text-emerald-400',
    [KnowledgeArea.HUMANAS]: 'text-orange-600 dark:text-orange-400',
    [KnowledgeArea.LINGUAGENS]: 'text-rose-600 dark:text-rose-400',
    [KnowledgeArea.REDACAO]: 'text-brand-primary',
    [KnowledgeArea.BASIC]: 'text-gray-600 dark:text-gray-400',
  };

  const areaLightBgColors: Record<KnowledgeArea, string> = {
    [KnowledgeArea.EXATAS]: 'bg-purple-50 dark:bg-purple-500/5',
    [KnowledgeArea.NATUREZA]: 'bg-emerald-50 dark:bg-emerald-500/5',
    [KnowledgeArea.HUMANAS]: 'bg-orange-50 dark:bg-orange-500/5',
    [KnowledgeArea.LINGUAGENS]: 'bg-rose-50 dark:bg-rose-500/5',
    [KnowledgeArea.REDACAO]: 'bg-brand-primary/5 dark:bg-brand-primary/5',
    [KnowledgeArea.BASIC]: 'bg-gray-50 dark:bg-gray-500/5',
  };

  const accentColor = areaColors[essay.area] || 'bg-brand-primary';
  const accentText = areaTextColors[essay.area] || 'text-brand-primary';
  const accentLightBg = areaLightBgColors[essay.area] || 'bg-brand-primary/5';
  const accentForegroundClass = (essay.area === KnowledgeArea.REDACAO) 
    ? 'text-[var(--brand-primary-foreground,#FFFFFF)]' 
    : 'text-white';

  const getLogoSrc = (area: KnowledgeArea) => {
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
        return "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt";
    }
  };

  return (
    <div className="animate-fadeIn w-full max-w-4xl mx-auto pb-24 px-4 space-y-8" id="results-wrapper">
      
      {/* Elegant Header with Back Button */}
      <div className="flex items-center gap-4 border-b border-gray-200 dark:border-brand-darkBorder pb-4" id="results-header">
        <button 
          onClick={onBack}
          className="p-3 bg-white dark:bg-brand-darkSurface rounded-2xl shadow-sm hover:bg-gray-50 dark:hover:bg-brand-darkBorder transition-all text-gray-500 dark:text-gray-300 group cursor-pointer border border-gray-200 dark:border-transparent"
          title="Voltar"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-0.5 transition-transform" />
        </button>
        <div>
          <span className="text-[10px] font-bold uppercase text-brand-primary tracking-widest block">Avaliação Finalizada</span>
          <h1 className="text-xl md:text-2xl font-bold text-brand-black dark:text-white tracking-tight">
            {isRedacao ? 'Correção de Redação ENEM' : `Tutoria: ${essay.subject}`}
          </h1>
        </div>
      </div>

      {/* 1. REDAÇÃO CORRECTION LAYOUT (Clean, optimized, User First) */}
      {isRedacao && essay.correction ? (
        <div className="space-y-8" id="essay-results-container">
          
          {/* ESSAY TOPIC CARD */}
          <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm relative overflow-hidden">
            <span className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5 block">Tema da Redação</span>
            <h2 className="text-lg md:text-xl font-bold text-brand-black dark:text-white leading-relaxed tracking-tight">
              {essay.correction.topic || essay.topic}
            </h2>
          </div>

          {/* SINGLE UNIFIED GENERAL SCORE CARD */}
          <div className={`${accentColor} ${accentForegroundClass} p-8 md:p-10 rounded-[2.5rem] text-center shadow-md relative overflow-hidden flex flex-col items-center justify-center`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full -ml-16 -mb-16 blur-2xl pointer-events-none" />
            
            <span className="text-xs font-bold uppercase tracking-widest mb-2 opacity-85 animate-pulse">Nota Geral ENEM</span>
            <div className="text-6xl md:text-7xl font-black tracking-tighter mb-3">
              {essay.correction.finalScore || essay.score} <span className="text-2xl md:text-3xl font-medium opacity-70">/ 1000</span>
            </div>
            <div className="px-5 py-1.5 bg-current/10 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm">
              {(essay.correction.finalScore || essay.score || 0) >= 900 ? 'Excelente' : 
               (essay.correction.finalScore || essay.score || 0) >= 700 ? 'Bom Desempenho' :
               (essay.correction.finalScore || essay.score || 0) >= 500 ? 'Mediano' : 'Precisa Praticar'}
            </div>
          </div>

          {/* PERFORMANCE BY COMPETENCY (Nota + Feedback side by side/linear per competency) */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest px-2">
              Pontuação e Feedback por Competência
            </h3>

            <div className="grid grid-cols-1 gap-4">
              {Object.keys(essay.correction.competencies || {}).map((compName) => {
                const score = essay.correction!.competencies[compName as keyof typeof essay.correction.competencies] || 0;
                
                let explanation = '';
                if (compName === 'Competência I') explanation = 'Domínio da norma culta da língua escrita.';
                else if (compName === 'Competência II') explanation = 'Compreensão do tema e gênero textual.';
                else if (compName === 'Competência III') explanation = 'Seleção e interpretação de informações (projeto de texto).';
                else if (compName === 'Competência IV') explanation = 'Domínio de mecanismos linguísticos (coesão e coerência).';
                else if (compName === 'Competência V') explanation = 'Proposta de intervenção e direitos humanos.';

                const feedbackDesc = essay.correction!.feedback.competencyFeedback[compName as keyof typeof essay.correction.feedback.competencyFeedback] || '';

                return (
                  <div key={compName} className="bg-white dark:bg-brand-darkSurface p-5 md:p-6 rounded-2xl border border-gray-200 dark:border-brand-darkBorder space-y-3 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-sm md:text-base text-brand-black dark:text-white flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${accentColor}`} />
                          {compName}
                        </h4>
                        <p className="text-[11px] text-gray-400 dark:text-gray-500 font-medium">{explanation}</p>
                      </div>
                      <div className={`${accentLightBg} px-3 py-1.5 rounded-xl border ${accentText} shrink-0 text-xs font-bold`}>
                        <span className="text-sm font-black">{score}</span> / 200
                      </div>
                    </div>

                    <div className="w-full bg-gray-50 dark:bg-brand-darkBg h-2 rounded-full overflow-hidden">
                      <div className={`h-full ${accentColor} rounded-full`} style={{ width: `${(score / 200) * 100}%` }} />
                    </div>

                    <div className="p-3 bg-gray-50 dark:bg-brand-darkBg/30 rounded-xl border border-gray-200 dark:border-brand-darkBorder flex items-start gap-2.5">
                      <CornerDownRight size={14} className="text-gray-400 mt-0.5 shrink-0" />
                      <p className="text-xs md:text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-semibold">
                        {feedbackDesc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ADVICE, ATTENTION & CONGRATULATIONS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Pontos de Atenção */}
            <div className="p-6 bg-amber-500/5 rounded-2xl border border-amber-500/10 space-y-3">
              <span className="text-[11px] font-bold text-amber-600 uppercase tracking-widest flex items-center gap-1.5">
                <Target size={14} />
                Ponto de atenção
              </span>
              <ul className="space-y-2">
                {(essay.correction.feedback.attention || []).map((item, i) => (
                  <li key={i} className="text-xs text-gray-600 dark:text-gray-300 flex items-start gap-2 leading-relaxed font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Como Melhorar */}
            <div className="p-6 bg-brand-primary/5 rounded-2xl border border-brand-primary/10 space-y-3">
              <span className="text-[11px] font-bold text-brand-primary uppercase tracking-widest flex items-center gap-1.5">
                <Lightbulb size={14} />
                Como melhorar
              </span>
              <ul className="space-y-2">
                {(essay.correction.feedback.improvements || []).map((item, i) => (
                  <li key={i} className="text-xs text-gray-600 dark:text-gray-300 flex items-start gap-2 leading-relaxed font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-primary mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Pontos Fortes */}
            <div className="p-6 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 space-y-3">
              <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1.5">
                <CheckCircle2 size={14} />
                Pontos fortes
              </span>
              <ul className="space-y-2">
                {(essay.correction.feedback.congratulations || []).map((item, i) => (
                  <li key={i} className="text-xs text-gray-600 dark:text-gray-300 flex items-start gap-2 leading-relaxed font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* COLLAPSIBLE TRANSCRIPTION */}
          <div className="bg-white dark:bg-brand-darkSurface p-5 md:p-6 rounded-2xl border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-brand-primary" />
              <h4 className="font-bold text-sm text-brand-black dark:text-white">Rascunho Corrigido</h4>
            </div>
            <div className="bg-[#FAF9F5] dark:bg-brand-darkBg/40 p-4 md:p-6 rounded-xl border border-amber-100 dark:border-brand-darkBorder shadow-inner text-gray-800 dark:text-gray-200 whitespace-pre-wrap font-serif text-sm leading-relaxed italic">
              {essay.correction.originalEssay || essay.originalSubmission?.content}
            </div>
          </div>

          {/* RESUMO PEDAGÓGICO CURTO NO FINAL */}
          <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <img 
                src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
                alt="Donome Logo" 
                className="w-4 h-4 object-contain shrink-0"
                referrerPolicy="no-referrer"
              />
              <h3 className="text-xs font-bold uppercase tracking-widest text-brand-black dark:text-white">Resumo Pedagógico</h3>
            </div>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed text-sm md:text-base font-semibold">
              {essay.correction.feedback.summary}
            </p>
          </div>

          {/* BACK TO WRITING ACTION BUTTON */}
          <div className="text-center pt-4">
            <button 
              onClick={onBack}
              className="px-10 py-4 bg-brand-black dark:bg-white text-white dark:text-brand-black font-bold text-xs uppercase tracking-widest rounded-2xl hover:opacity-90 transition-opacity cursor-pointer shadow-md"
            >
              Voltar e Escrever Nova Redação
            </button>
          </div>

        </div>
      ) : (
        /* 2. DYNAMIC TUTORING STUDY CONTINUOUS CHAT VIEW */
        essay.tutoring && (
          <div className="space-y-6" id="tutoring-results-container">
            
            {/* Top Chat Status & Explicit End Chat button */}
            <div className="bg-white dark:bg-brand-darkSurface p-4 rounded-2xl border border-gray-200 dark:border-brand-darkBorder shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className={`w-2.5 h-2.5 rounded-full ${essay.chatClosed ? 'bg-gray-400' : 'bg-emerald-500 animate-pulse'} shrink-0`} />
                <div>
                  <span className="text-xs font-black text-brand-black dark:text-white uppercase tracking-wider block">
                    {essay.chatClosed ? 'Atendimento Finalizado' : 'Atendimento Ativo'}
                  </span>
                  <span className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold leading-none block mt-0.5">
                    {essay.chatClosed ? 'Este chat está bloqueado para novas mensagens' : 'Tire suas dúvidas pedagógicas com a nossa IA'}
                  </span>
                </div>
              </div>

              {!essay.chatClosed && (
                <button
                  onClick={() => {
                    if (onCloseChat) {
                      onCloseChat(essay.id);
                    }
                  }}
                  className="w-full sm:w-auto px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 hover:text-red-600 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer border border-red-500/10 transition-all text-center"
                >
                  Encerrar Atendimento
                </button>
              )}
            </div>
            
            <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2 pb-4 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
              {messages.map((msg) => (
                <div 
                  key={msg.id} 
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}
                >
                  {msg.sender === 'user' ? (
                    <div className="max-w-[85%] bg-gray-105 dark:bg-brand-darkBorder/40 p-4 md:p-5 rounded-2xl rounded-tr-none shadow-sm text-right border border-gray-200 dark:border-brand-darkBg/60">
                      <span className="text-[9px] font-bold uppercase text-gray-400 block mb-1">Sua dúvida</span>
                      <p className="text-gray-700 dark:text-gray-200 font-semibold text-sm">
                        {msg.text}
                      </p>
                    </div>
                  ) : (
                    <div className="w-full max-w-[90%] bg-white dark:bg-brand-darkSurface p-5 md:p-6 rounded-2xl rounded-tl-none border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-4">
                      <div className="flex items-center gap-3 border-b border-gray-50 dark:border-brand-darkBorder pb-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-brand-darkSurface border ${accentLightBg}`}>
                          <Logo src={getLogoSrc(essay.area)} className="w-5 h-5 object-contain" />
                        </div>
                        <div>
                          <h4 className="font-bold text-brand-black dark:text-white text-sm">Explicação Pedagógica</h4>
                          <p className="text-[9px] text-gray-400 uppercase tracking-widest font-semibold">{essay.subject}</p>
                        </div>
                      </div>

                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <div className="text-gray-700 dark:text-gray-300 leading-relaxed text-sm md:text-base font-semibold whitespace-pre-wrap">
                          {msg.text}
                        </div>
                      </div>

                      {/* Integrated Concepts key points inside the balloon */}
                      {msg.keyPoints && msg.keyPoints.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-brand-darkBorder space-y-2">
                          <h5 className="text-[11px] font-bold uppercase tracking-widest text-brand-black dark:text-white flex items-center gap-1.5">
                            <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />
                            Conceitos para Lembrar:
                          </h5>
                          <div className="flex flex-wrap gap-2">
                            {msg.keyPoints.map((point, idx) => (
                              <span 
                                key={idx} 
                                className={`text-xs px-3 py-1.5 rounded-xl font-bold leading-relaxed border ${accentLightBg} border-brand-primary/10 ${accentText} shadow-sm bg-white dark:bg-brand-darkSurface`}
                              >
                                {point}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              
              {/* Spinner when waiting for AI answer */}
              {isSendingMessage && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-white dark:bg-brand-darkSurface p-4 rounded-2xl rounded-tl-none border border-gray-200 dark:border-brand-darkBorder shadow-sm flex items-center gap-3">
                    <Loader2 size={18} className={`animate-spin ${accentText}`} />
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">Tutor está respondendo...</span>
                  </div>
                </div>
              )}
            </div>

            {/* CONTINUOUS CHAT INPUT BOX OR CLOSED NOTICE */}
            {essay.chatClosed ? (
              <div className="bg-violet-500/5 dark:bg-violet-500/10 border border-violet-500/20 rounded-2xl p-5 text-center space-y-1.5 shadow-sm">
                <span className="text-[10px] font-bold uppercase text-violet-600 dark:text-violet-400 tracking-wider">Atendimento Finalizado</span>
                <p className="text-xs md:text-sm text-gray-600 dark:text-gray-300 font-semibold leading-relaxed">
                  Este chat de dúvidas foi encerrado. Caso queira conversar novamente com o tutor ou tirar novas dúvidas, por favor crie um novo atendimento a partir do menu inicial.
                </p>
              </div>
            ) : (
              <div className="bg-white dark:bg-brand-darkSurface p-4 rounded-2xl border border-gray-200 dark:border-brand-darkBorder shadow-sm flex items-center gap-3">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendChatMessage();
                    }
                  }}
                  disabled={isSendingMessage}
                  placeholder="Continue tirando suas dúvidas sobre este tema..."
                  className="flex-1 bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder px-4 py-3.5 rounded-xl text-xs font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                />
                <button
                  onClick={handleSendChatMessage}
                  disabled={isSendingMessage || !inputText.trim()}
                  className={`p-3.5 ${accentColor} ${accentForegroundClass} rounded-xl hover:opacity-90 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-sm`}
                >
                  <Send size={16} />
                </button>
              </div>
            )}

            {/* Back action button */}
            <div className="text-center pt-2">
              <button 
                onClick={() => {
                  if (!essay.chatClosed && onCloseChat) {
                    onCloseChat(essay.id);
                  }
                  onBack();
                }}
                className="px-8 py-3.5 bg-brand-black dark:bg-white text-white dark:text-brand-black font-bold text-xs uppercase tracking-widest rounded-2xl hover:opacity-90 transition-opacity cursor-pointer shadow-md"
              >
                {essay.chatClosed ? 'Voltar ao Histórico' : 'Encerrar Chat e Voltar'}
              </button>
            </div>

          </div>
        )
      )}

    </div>
  );
};

export default ResultsPage;
