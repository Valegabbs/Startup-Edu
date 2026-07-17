export enum Tab {
  HOME = 'HOME',
  APP = 'APP',
  PORTAL = 'PORTAL',
  SCHOOL_DASHBOARD = 'SCHOOL_DASHBOARD',
  HISTORY = 'HISTORY',
  EVOLUTION = 'EVOLUTION',
  THEMES = 'THEMES',
  SETTINGS = 'SETTINGS',
  RESULTS = 'RESULTS',
  FAQ = 'FAQ',
  SOBRE_NOS = 'SOBRE_NOS',
  CONTATO = 'CONTATO',
  POLITICA_PRIVACIDADE = 'POLITICA_PRIVACIDADE',
  TERMOS_USO = 'TERMOS_USO',
  BLOG = 'BLOG',
  BLOG_POST = 'BLOG_POST'
}

export enum KnowledgeArea {
  EXATAS = 'EXATAS',
  NATUREZA = 'NATUREZA',
  HUMANAS = 'HUMANAS',
  LINGUAGENS = 'LINGUAGENS',
  REDACAO = 'REDACAO',
  BASIC = 'BASIC'
}

export interface UserProfile {
  name: string;
  nickname: string;
  avatar?: string;
  defaultArea: KnowledgeArea;
  weeklyEssayGoal?: number;
  dailyStudyGoal?: number;
  weeklyStudyGoal?: number;
}

export interface EssaySubmission {
  topic: string;
  content: string;
  file?: File | null;
  responseLength?: 'short' | 'long';
}

export interface CompetencyScores {
  'Competência I': number;
  'Competência II': number;
  'Competência III': number;
  'Competência IV': number;
  'Competência V': number;
}

export interface CompetencyFeedback {
  'Competência I': string;
  'Competência II': string;
  'Competência III': string;
  'Competência IV': string;
  'Competência V': string;
}

export interface EssayCorrection {
  finalScore: number;
  competencies: CompetencyScores;
  feedback: {
    summary: string;
    improvements: string[];
    attention: string[];
    congratulations: string[];
    competencyFeedback: CompetencyFeedback;
  };
  originalEssay?: string;
  topic: string;
}

export interface TutoringResponse {
  subject: string;
  topic: string;
  explanation: string;
  keyPoints: string[];
  suggestedNextSteps: string[];
  responseLength?: 'short' | 'long';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  keyPoints?: string[];
}

export interface HistoryItem {
  id: string;
  topic: string;
  date: string;
  status: 'Enviado' | 'Corrigido' | 'Erro';
  score?: number;
  correction?: EssayCorrection;
  tutoring?: TutoringResponse;
  area: KnowledgeArea;
  subject: string;
  originalSubmission?: EssaySubmission;
  chatClosed?: boolean;
  chatMessages?: ChatMessage[];
}
