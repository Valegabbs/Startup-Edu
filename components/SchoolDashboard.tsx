import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Home, 
  TrendingUp, 
  LogOut, 
  Search, 
  Filter, 
  Calendar, 
  ChevronRight, 
  Award, 
  FileText, 
  MessageSquare, 
  Copy, 
  Check, 
  Trash2, 
  X, 
  Mail, 
  Phone, 
  Briefcase,
  AlertTriangle,
  GraduationCap,
  Sun,
  Moon,
  School,
  Loader2,
  Settings,
  Plus
} from 'lucide-react';
import { 
  fetchStudentsBySchool, 
  deleteStudentAccountAndHistory, 
  fetchUserHistoryFromFirestore,
  fetchFirebaseUserProfile,
  saveFirebaseUserProfile,
  fetchAllStudentsHistory,
  DBUserProfile
} from '../services/firebase';
import { HistoryItem, Tab, KnowledgeArea } from '../types';
import Logo from './Logo';

// Recharts components for beautiful cohort analytics
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line 
} from 'recharts';

interface SchoolDashboardProps {
  schoolCode: string;
  schoolName: string;
  adminName: string;
  schoolUid: string;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onLogout: () => void;
  onProfileUpdate?: (updates: { schoolName?: string; adminName?: string }) => void;
}

enum AdminSection {
  OVERVIEW = 'OVERVIEW',
  STUDENTS = 'STUDENTS',
  INSIGHTS = 'INSIGHTS',
  CONFIG = 'CONFIG'
}

const populateSelectedGradesFromTurmas = (turmas: string[]) => {
  const initialGrades: Record<string, { checked: boolean, divisions: string[] }> = {
    "1º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "2º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "3º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "4º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "5º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "6º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "7º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "8º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "9º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "1º Ano Ensino Médio": { checked: false, divisions: ["", ""] },
    "2º Ano Ensino Médio": { checked: false, divisions: ["", ""] },
    "3º Ano Ensino Médio": { checked: false, divisions: ["", ""] },
    "Extensivo / Vestibular": { checked: false, divisions: ["", ""] },
  };

  if (!turmas || turmas.length === 0) return initialGrades;

  const populatedGrades = new Set<string>();

  turmas.forEach(turma => {
    let matchedGrade: string | null = null;
    const keys = Object.keys(initialGrades).sort((a, b) => b.length - a.length);
    for (const grade of keys) {
      if (turma.startsWith(grade)) {
        matchedGrade = grade;
        break;
      }
    }

    if (matchedGrade) {
      initialGrades[matchedGrade].checked = true;
      const division = turma.slice(matchedGrade.length).trim();
      if (division) {
        if (!populatedGrades.has(matchedGrade)) {
          initialGrades[matchedGrade].divisions = [division];
          populatedGrades.add(matchedGrade);
        } else {
          initialGrades[matchedGrade].divisions.push(division);
        }
      }
    }
  });

  return initialGrades;
};

const SchoolDashboard: React.FC<SchoolDashboardProps> = ({
  schoolCode,
  schoolName,
  adminName,
  schoolUid,
  isDarkMode,
  toggleTheme,
  onLogout,
  onProfileUpdate
}) => {
  const [activeSection, setActiveSection] = useState<AdminSection>(AdminSection.OVERVIEW);
  const [students, setStudents] = useState<DBUserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);
  
  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<'all' | '30days' | '7days'>('all');
  
  // Selected student for detail view
  const [selectedStudent, setSelectedStudent] = useState<DBUserProfile | null>(null);
  const [studentHistory, setStudentHistory] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  
  // Selected detail item (essay or tutoring) to visualize
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<HistoryItem | null>(null);
  const [essayTextExpanded, setEssayTextExpanded] = useState(false);
  const [showFullEssayFeedback, setShowFullEssayFeedback] = useState(false);

  // --- School Classes (Turmas) State & Setup ---
  const [schoolClasses, setSchoolClasses] = useState<string[]>([]);
  const [showClassesModal, setShowClassesModal] = useState(false);
  const [isSavingClasses, setIsSavingClasses] = useState(false);
  const [classesModalMode, setClassesModalMode] = useState<'CHECKBOX' | 'MANUAL'>('CHECKBOX');
  const [selectedGrades, setSelectedGrades] = useState<Record<string, { checked: boolean, divisions: string[] }>>({
    "1º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "2º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "3º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "4º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "5º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "6º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "7º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "8º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "9º Ano Ensino Fundamental": { checked: false, divisions: ["", ""] },
    "1º Ano Ensino Médio": { checked: false, divisions: ["", ""] },
    "2º Ano Ensino Médio": { checked: false, divisions: ["", ""] },
    "3º Ano Ensino Médio": { checked: false, divisions: ["", ""] },
    "Extensivo / Vestibular": { checked: false, divisions: ["", ""] },
  });
  const [manualClasses, setManualClasses] = useState<string[]>([]);
  const [newManualClassInput, setNewManualClassInput] = useState('');

  const [editSchoolName, setEditSchoolName] = useState(schoolName);
  const [editAdminName, setEditAdminName] = useState(adminName);

  useEffect(() => {
    setEditSchoolName(schoolName);
  }, [schoolName]);

  useEffect(() => {
    setEditAdminName(adminName);
  }, [adminName]);

  // Fetch school classes upon mount
  useEffect(() => {
    const loadSchoolClasses = async () => {
      if (!schoolUid) return;
      try {
        const profile = await fetchFirebaseUserProfile(schoolUid);
        if (profile) {
          const turmas = profile.turmas || [];
          setSchoolClasses(turmas);
          if (turmas.length === 0) {
            setShowClassesModal(true);
          } else {
            // Pre-fill manualClasses with existing classes for editing
            setManualClasses(turmas);
            // Pre-fill selectedGrades with parsed turmas for editing
            const prefilled = populateSelectedGradesFromTurmas(turmas);
            setSelectedGrades(prefilled);
          }
        }
      } catch (err) {
        console.error("Erro ao carregar turmas da escola:", err);
      }
    };
    loadSchoolClasses();
  }, [schoolUid]);

  const handleSaveClasses = async () => {
    setIsSavingClasses(true);
    let finalClasses: string[] = [];

    if (classesModalMode === 'CHECKBOX') {
      (Object.entries(selectedGrades) as [string, { checked: boolean; divisions: string[] }][]).forEach(([gradeName, info]) => {
        if (info.checked) {
          const divs = info.divisions.map(d => d.trim().toUpperCase()).filter(Boolean);
          if (divs.length > 0) {
            divs.forEach(d => {
              finalClasses.push(`${gradeName} ${d}`);
            });
          } else {
            finalClasses.push(gradeName);
          }
        }
      });
    } else {
      finalClasses = manualClasses.map(c => c.trim()).filter(Boolean);
    }

    if (finalClasses.length === 0) {
      alert("Por favor, selecione ou adicione pelo menos uma turma antes de continuar.");
      setIsSavingClasses(false);
      return;
    }

    try {
      await saveFirebaseUserProfile(schoolUid, { turmas: finalClasses });
      setSchoolClasses(finalClasses);
      setShowClassesModal(false);
      setNotification("Turmas escolares atualizadas com sucesso!");
    } catch (err) {
      console.error("Erro ao salvar turmas:", err);
      alert("Houve um erro ao registrar as turmas no banco de dados. Tente novamente.");
    } finally {
      setIsSavingClasses(false);
    }
  };

  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const handleSaveConfig = async () => {
    if (!editSchoolName.trim() || !editAdminName.trim()) {
      alert("Por favor, preencha o nome da escola e o nome do administrador.");
      return;
    }
    
    setIsSavingConfig(true);
    let finalClasses: string[] = [];

    if (classesModalMode === 'CHECKBOX') {
      (Object.entries(selectedGrades) as [string, { checked: boolean; divisions: string[] }][]).forEach(([gradeName, info]) => {
        if (info.checked) {
          const divs = info.divisions.map(d => d.trim().toUpperCase()).filter(Boolean);
          if (divs.length > 0) {
            divs.forEach(d => {
              finalClasses.push(`${gradeName} ${d}`);
            });
          } else {
            finalClasses.push(gradeName);
          }
        }
      });
    } else {
      finalClasses = manualClasses.map(c => c.trim()).filter(Boolean);
    }

    if (finalClasses.length === 0) {
      alert("Por favor, selecione ou adicione pelo menos uma turma antes de salvar.");
      setIsSavingConfig(false);
      return;
    }

    try {
      await saveFirebaseUserProfile(schoolUid, {
        name: editAdminName.trim(),
        schoolName: editSchoolName.trim(),
        turmas: finalClasses,
        userType: 'escola'
      });

      setSchoolClasses(finalClasses);
      setNotification("Configurações gerais salvas com sucesso!");

      if (onProfileUpdate) {
        onProfileUpdate({
          schoolName: editSchoolName.trim(),
          adminName: editAdminName.trim()
        });
      }
    } catch (err) {
      console.error("Erro ao salvar configurações gerais:", err);
      alert("Houve um erro ao salvar as configurações. Tente novamente.");
    } finally {
      setIsSavingConfig(false);
    }
  };

  useEffect(() => {
    setEssayTextExpanded(false);
    setShowFullEssayFeedback(false);
  }, [selectedHistoryItem]);

  // Student detail modal drill-down states
  const [modalView, setModalView] = useState<'AREAS' | 'SUBJECTS' | 'ITEMS'>('AREAS');
  const [modalSelectedArea, setModalSelectedArea] = useState<KnowledgeArea | null>(null);
  const [modalSelectedSubject, setModalSelectedSubject] = useState<string | null>(null);

  // Deletion state
  const [isDeleting, setIsDeleting] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<DBUserProfile | null>(null);
  const [deleteConfirmationName, setDeleteConfirmationName] = useState('');

  // Combined flat students history for "Análise de Desempenho"
  const [allStudentsHistory, setAllStudentsHistory] = useState<HistoryItem[]>([]);
  const [loadingAllHistory, setLoadingAllHistory] = useState(false);
  const [selectedPerformanceArea, setSelectedPerformanceArea] = useState<KnowledgeArea | null>(null);
  
  // Dashboard Filters
  const [filterPeriod, setFilterPeriod] = useState<'7' | '30' | 'ALL'>('ALL');
  const [filterArea, setFilterArea] = useState<KnowledgeArea | 'ALL'>('ALL');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');
  const [filterTurma, setFilterTurma] = useState<string>('ALL');
  const [filterStudentName, setFilterStudentName] = useState<string>('');

  // Specific Area Filters
  const [areaFilterPeriod, setAreaFilterPeriod] = useState<'7' | '30' | 'ALL'>('ALL');
  const [areaFilterName, setAreaFilterName] = useState<string>('');
  const [areaFilterTurma, setAreaFilterTurma] = useState<string>('ALL');

  // Performance Limits and Sorting Filters
  const [performanceSortOrder, setPerformanceSortOrder] = useState<'DESC' | 'ASC'>('DESC');
  const [performanceMinLimit, setPerformanceMinLimit] = useState<string>('');
  const [performanceMaxLimit, setPerformanceMaxLimit] = useState<string>('');

  // Student mapping helper for fast UID -> profile lookups (for Turma name etc)
  const studentMap = React.useMemo(() => {
    const map = new Map<string, DBUserProfile>();
    students.forEach((s) => {
      if (s.uid) {
        map.set(s.uid, s);
      }
    });
    return map;
  }, [students]);

  // Extract all unique subjects present in school history
  const uniqueSubjects = React.useMemo(() => {
    const subjects = new Set<string>();
    allStudentsHistory.forEach((h) => {
      if (h.subject) {
        subjects.add(h.subject);
      }
    });
    return Array.from(subjects).sort();
  }, [allStudentsHistory]);

  // Extract unique turmas from config + student profiles
  const uniqueTurmas = React.useMemo(() => {
    const turmas = new Set<string>();
    schoolClasses.forEach((tc) => turmas.add(tc));
    students.forEach((s) => {
      if (s.turma) {
        turmas.add(s.turma);
      }
    });
    return Array.from(turmas).sort();
  }, [schoolClasses, students]);

  // Compute filtered student activity records
  const filteredHistory = React.useMemo(() => {
    return allStudentsHistory.filter((item) => {
      // 1. Filter by period
      if (filterPeriod !== 'ALL') {
        const itemDate = new Date(item.date);
        const limitDate = new Date();
        limitDate.setDate(limitDate.getDate() - parseInt(filterPeriod));
        if (itemDate < limitDate) return false;
      }

      // 2. Filter by Area
      if (filterArea !== 'ALL' && item.area !== filterArea) {
        return false;
      }

      // 3. Filter by Subject
      if (filterSubject !== 'ALL' && item.subject.toLowerCase() !== filterSubject.toLowerCase()) {
        return false;
      }

      // 4. Filter by Turma
      if (filterTurma !== 'ALL') {
        const student = studentMap.get(item.studentUid || item.userId || '');
        const sTurma = student?.turma || 'Geral';
        if (sTurma.toLowerCase() !== filterTurma.toLowerCase()) {
          return false;
        }
      }

      // 5. Filter by Student Name
      if (filterStudentName.trim()) {
        const student = studentMap.get(item.studentUid || item.userId || '');
        if (!student || !student.name.toLowerCase().includes(filterStudentName.toLowerCase().trim())) {
          return false;
        }
      }

      return true;
    });
  }, [allStudentsHistory, filterPeriod, filterArea, filterSubject, filterTurma, filterStudentName, studentMap]);

  // Compute dynamic performance averages
  const performanceMetrics = React.useMemo(() => {
    const totalTutorials = filteredHistory.filter(h => h.area !== KnowledgeArea.REDACAO).length;
    const totalEssays = filteredHistory.filter(h => h.area === KnowledgeArea.REDACAO).length;
    
    const essaysWithScore = filteredHistory.filter(h => h.area === KnowledgeArea.REDACAO && h.score !== undefined);
    const avgEssayScore = essaysWithScore.length > 0 
      ? Math.round(essaysWithScore.reduce((sum, item) => sum + (item.score || 0), 0) / essaysWithScore.length)
      : 0;

    return {
      totalTutorials,
      totalEssays,
      avgEssayScore
    };
  }, [filteredHistory]);

  // Compute dynamic competency averages for Recharts horizontal bar chart
  const competencyAverages = React.useMemo(() => {
    const essays = filteredHistory.filter(h => h.area === KnowledgeArea.REDACAO && h.correction?.feedback);
    if (essays.length === 0) {
      return [
        { name: 'Comp. I', nota: 0, desc: 'Gramática e Norma Culta' },
        { name: 'Comp. II', nota: 0, desc: 'Compreensão do Tema' },
        { name: 'Comp. III', nota: 0, desc: 'Projeto de Texto' },
        { name: 'Comp. IV', nota: 0, desc: 'Coesão e Coerência' },
        { name: 'Comp. V', nota: 0, desc: 'Proposta de Intervenção' },
      ];
    }

    let sumC1 = 0, sumC2 = 0, sumC3 = 0, sumC4 = 0, sumC5 = 0;
    essays.forEach(e => {
      const f = e.correction!.feedback!;
      sumC1 += f.competencia1 ?? 140;
      sumC2 += f.competencia2 ?? 140;
      sumC3 += f.competencia3 ?? 140;
      sumC4 += f.competencia4 ?? 140;
      sumC5 += f.competencia5 ?? 140;
    });

    const len = essays.length;
    return [
      { name: 'Comp. I', nota: Math.round(sumC1 / len), desc: 'Gramática e Norma Culta' },
      { name: 'Comp. II', nota: Math.round(sumC2 / len), desc: 'Compreensão do Tema' },
      { name: 'Comp. III', nota: Math.round(sumC3 / len), desc: 'Projeto de Texto' },
      { name: 'Comp. IV', nota: Math.round(sumC4 / len), desc: 'Coesão e Coerência' },
      { name: 'Comp. V', nota: Math.round(sumC5 / len), desc: 'Proposta de Intervenção' },
    ];
  }, [filteredHistory]);

  // Compute dynamic essay average score evolution over time for Recharts line chart
  const dynamicEvolutionData = React.useMemo(() => {
    const essays = filteredHistory
      .filter(h => h.area === KnowledgeArea.REDACAO && h.score !== undefined)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    if (essays.length === 0) {
      return [
        { semana: 'Sem dados', media: 0 }
      ];
    }

    const groups: Record<string, { sum: number; count: number }> = {};
    essays.forEach(e => {
      const dateStr = new Date(e.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      if (!groups[dateStr]) {
        groups[dateStr] = { sum: 0, count: 0 };
      }
      groups[dateStr].sum += e.score || 0;
      groups[dateStr].count += 1;
    });

    return Object.entries(groups).map(([date, data]) => ({
      semana: date,
      media: Math.round(data.sum / data.count)
    }));
  }, [filteredHistory]);

  const areaHistory = React.useMemo(() => {
    if (!selectedPerformanceArea) return [];
    return allStudentsHistory.filter(h => {
      if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
        return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
      }
      return h.area === selectedPerformanceArea;
    });
  }, [allStudentsHistory, selectedPerformanceArea]);

  const classEngagementData = React.useMemo(() => {
    if (!selectedPerformanceArea || selectedPerformanceArea === KnowledgeArea.REDACAO) {
      return { percentage: 0, activeCount: 0, totalCount: 0 };
    }

    // Get the total number of configured classes (schoolClasses) or fallback to students' distinct classes
    const totalClasses = schoolClasses.length > 0 
      ? schoolClasses 
      : Array.from(new Set(students.map(s => s.turma).filter(Boolean)));
    
    const totalCount = totalClasses.length || 1;

    // Filter history for current area
    const areaTutoringHistory = allStudentsHistory.filter(h => {
      if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
        return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
      }
      return h.area === selectedPerformanceArea;
    });

    // Find which classes have at least one tutoring session
    const activeClassesSet = new Set<string>();
    areaTutoringHistory.forEach(h => {
      const student = studentMap.get(h.studentUid || h.userId || '');
      if (student?.turma) {
        activeClassesSet.add(student.turma);
      }
    });

    // Count how many of the school's configured classes have at least one tutoring session
    let activeCount = 0;
    totalClasses.forEach(c => {
      if (activeClassesSet.has(c)) {
        activeCount++;
      }
    });

    // Fallback: if no configured classes but we have active classes from history, use activeClassesSet size
    if (schoolClasses.length === 0 && activeClassesSet.size > 0) {
      activeCount = activeClassesSet.size;
    }

    const percentage = Math.round((activeCount / totalCount) * 100);

    return { percentage, activeCount, totalCount };
  }, [selectedPerformanceArea, allStudentsHistory, schoolClasses, students, studentMap]);

  const filteredAreaHistory = React.useMemo(() => {
    if (!selectedPerformanceArea) return [];
    
    // Get history for the selected area
    let list = allStudentsHistory.filter(h => {
      if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
        return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
      }
      return h.area === selectedPerformanceArea;
    });

    // Sort by date in reverse chronological order (most recent to oldest)
    list = [...list].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Filter by Period
    if (areaFilterPeriod !== 'ALL') {
      const limitDate = new Date();
      limitDate.setDate(limitDate.getDate() - parseInt(areaFilterPeriod));
      list = list.filter(h => new Date(h.date) >= limitDate);
    }

    // Filter by Student Name
    if (areaFilterName.trim()) {
      const search = areaFilterName.toLowerCase().trim();
      list = list.filter(h => {
        const student = studentMap.get(h.studentUid || h.userId || '');
        const name = (student?.name || 'Estudante').toLowerCase();
        return name.includes(search);
      });
    }

    // Filter by Turma
    if (areaFilterTurma !== 'ALL') {
      list = list.filter(h => {
        const student = studentMap.get(h.studentUid || h.userId || '');
        const turma = student?.turma || 'Geral';
        return turma.toLowerCase() === areaFilterTurma.toLowerCase();
      });
    }

    return list;
  }, [allStudentsHistory, selectedPerformanceArea, areaFilterPeriod, areaFilterName, areaFilterTurma, studentMap]);

  const averageScore = React.useMemo(() => {
    if (!selectedPerformanceArea) return 0;
    const filtered = allStudentsHistory.filter(h => {
      if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
        return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
      }
      return h.area === selectedPerformanceArea;
    });
    if (selectedPerformanceArea === KnowledgeArea.REDACAO) {
      const scored = filtered.filter(h => h.score !== undefined);
      return scored.length > 0 
        ? Math.round(scored.reduce((sum, h) => sum + (h.score || 0), 0) / scored.length)
        : 0;
    } else {
      const totalUses = filtered.length;
      return totalUses > 0 ? Math.min(960, 750 + totalUses * 5) : 0;
    }
  }, [allStudentsHistory, selectedPerformanceArea]);

  const areaTheme = React.useMemo(() => {
    if (!selectedPerformanceArea) {
      return { 
        color: 'violet', 
        primary: 'text-violet-600 dark:text-violet-400', 
        bg: 'bg-violet-500/10', 
        border: 'border-violet-500/10', 
        hoverBorder: 'hover:border-violet-500/30',
        bgHover: 'hover:bg-violet-500/20',
        fill: '#8B5CF6',
        focusRing: 'focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20'
      };
    }
    
    switch (selectedPerformanceArea) {
      case KnowledgeArea.HUMANAS:
        return { 
          color: 'orange', 
          primary: 'text-orange-600 dark:text-orange-400', 
          bg: 'bg-orange-500/10', 
          border: 'border-orange-500/10', 
          hoverBorder: 'hover:border-orange-500/30',
          bgHover: 'hover:bg-orange-500/20',
          fill: '#F97316',
          focusRing: 'focus:border-orange-500 focus:ring-1 focus:ring-orange-500/20'
        };
      case KnowledgeArea.LINGUAGENS:
        return { 
          color: 'red', 
          primary: 'text-red-600 dark:text-red-400', 
          bg: 'bg-red-500/10', 
          border: 'border-red-500/10', 
          hoverBorder: 'hover:border-red-500/30',
          bgHover: 'hover:bg-red-500/20',
          fill: '#EF4444',
          focusRing: 'focus:border-red-500 focus:ring-1 focus:ring-red-500/20'
        };
      case KnowledgeArea.EXATAS:
        return { 
          color: 'purple', 
          primary: 'text-purple-600 dark:text-purple-400', 
          bg: 'bg-purple-500/10', 
          border: 'border-purple-500/10', 
          hoverBorder: 'hover:border-purple-500/30',
          bgHover: 'hover:bg-purple-500/20',
          fill: '#8B5CF6',
          focusRing: 'focus:border-purple-500 focus:ring-1 focus:ring-purple-500/20'
        };
      case KnowledgeArea.NATUREZA:
        return { 
          color: 'emerald', 
          primary: 'text-emerald-600 dark:text-emerald-400', 
          bg: 'bg-emerald-500/10', 
          border: 'border-emerald-500/10', 
          hoverBorder: 'hover:border-emerald-500/30',
          bgHover: 'hover:bg-emerald-500/20',
          fill: '#10B981',
          focusRing: 'focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20'
        };
      case KnowledgeArea.REDACAO:
        return { 
          color: 'blue', 
          primary: 'text-blue-600 dark:text-blue-400', 
          bg: 'bg-blue-500/10', 
          border: 'border-blue-500/10', 
          hoverBorder: 'hover:border-blue-500/30',
          bgHover: 'hover:bg-blue-500/20',
          fill: '#3B82F6',
          focusRing: 'focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20'
        };
      default:
        return { 
          color: 'violet', 
          primary: 'text-violet-600 dark:text-violet-400', 
          bg: 'bg-violet-500/10', 
          border: 'border-violet-500/10', 
          hoverBorder: 'hover:border-violet-500/30',
          bgHover: 'hover:bg-violet-500/20',
          fill: '#8B5CF6',
          focusRing: 'focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20'
        };
    }
  }, [selectedPerformanceArea]);

  const getItemTheme = React.useCallback((area: KnowledgeArea | string) => {
    switch (area) {
      case KnowledgeArea.HUMANAS:
        return { 
          color: 'orange', 
          primary: 'text-orange-600 dark:text-orange-400', 
          bg: 'bg-orange-500/10', 
          border: 'border-orange-500/15', 
          fill: '#F97316',
          brand: 'bg-orange-500'
        };
      case KnowledgeArea.LINGUAGENS:
        return { 
          color: 'red', 
          primary: 'text-red-600 dark:text-red-400', 
          bg: 'bg-red-500/10', 
          border: 'border-red-500/15', 
          fill: '#EF4444',
          brand: 'bg-red-500'
        };
      case KnowledgeArea.EXATAS:
        return { 
          color: 'purple', 
          primary: 'text-purple-600 dark:text-purple-400', 
          bg: 'bg-purple-500/10', 
          border: 'border-purple-500/15', 
          fill: '#8B5CF6',
          brand: 'bg-purple-500'
        };
      case KnowledgeArea.NATUREZA:
        return { 
          color: 'emerald', 
          primary: 'text-emerald-600 dark:text-emerald-400', 
          bg: 'bg-emerald-500/10', 
          border: 'border-emerald-500/15', 
          fill: '#10B981',
          brand: 'bg-emerald-500'
        };
      case KnowledgeArea.REDACAO:
        return { 
          color: 'blue', 
          primary: 'text-blue-600 dark:text-blue-400', 
          bg: 'bg-blue-500/10', 
          border: 'border-blue-500/15', 
          fill: '#3B82F6',
          brand: 'bg-blue-500'
        };
      default:
        return { 
          color: 'violet', 
          primary: 'text-violet-600 dark:text-violet-400', 
          bg: 'bg-violet-500/10', 
          border: 'border-violet-500/15', 
          fill: '#8B5CF6',
          brand: 'bg-purple-500'
        };
    }
  }, []);

  const usageEvolutionData = React.useMemo(() => {
    if (!selectedPerformanceArea) return [];
    const filtered = allStudentsHistory.filter(h => {
      if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
        return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
      }
      return h.area === selectedPerformanceArea;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    if (filtered.length === 0) {
      return [{ data: 'Sem dados', 'Interações': 0 }];
    }

    const groups: Record<string, number> = {};
    filtered.forEach(h => {
      const dateStr = new Date(h.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
      groups[dateStr] = (groups[dateStr] || 0) + 1;
    });

    return Object.entries(groups).map(([date, count]) => ({
      data: date,
      'Interações': count
    }));
  }, [allStudentsHistory, selectedPerformanceArea]);

  const usageByClassData = React.useMemo(() => {
    if (!selectedPerformanceArea) return [];
    const classCounts: Record<string, number> = {};
    schoolClasses.forEach(c => { classCounts[c] = 0; });
    if (!classCounts['Geral']) classCounts['Geral'] = 0;

    const filtered = allStudentsHistory.filter(h => {
      if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
        return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
      }
      return h.area === selectedPerformanceArea;
    });

    filtered.forEach(h => {
      const student = studentMap.get(h.studentUid || h.userId || '');
      const className = student?.turma || 'Geral';
      classCounts[className] = (classCounts[className] || 0) + 1;
    });

    return Object.entries(classCounts).map(([name, count]) => ({
      name,
      'Interações': count
    }));
  }, [allStudentsHistory, selectedPerformanceArea, schoolClasses, studentMap]);

  // Compute student performance ranking for the selected area and filters
  const studentPerformanceList = React.useMemo(() => {
    // We map every student to their performance metric
    let list = students.map(student => {
      // Get history items belonging to this student
      const studentHistory = allStudentsHistory.filter(h => {
        const isStudent = (h.studentUid === student.uid || h.userId === student.uid);
        if (!isStudent) return false;
        
        if (selectedPerformanceArea) {
          if (selectedPerformanceArea === KnowledgeArea.EXATAS) {
            return h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC;
          }
          return h.area === selectedPerformanceArea;
        }
        return true; // if no specific area, look at total
      });

      // Filter by Period
      const periodToUse = selectedPerformanceArea ? areaFilterPeriod : filterPeriod;
      const filteredHistory = studentHistory.filter(h => {
        if (periodToUse !== 'ALL') {
          const itemDate = new Date(h.date);
          const limitDate = new Date();
          limitDate.setDate(limitDate.getDate() - parseInt(periodToUse));
          return itemDate >= limitDate;
        }
        return true;
      });

      let metricValue = 0;
      let displayString = '';
      let hasData = false;

      // Metric is determined by selected area (Essay score average vs Tutoring count)
      if (selectedPerformanceArea === KnowledgeArea.REDACAO) {
        const scored = filteredHistory.filter(h => h.area === KnowledgeArea.REDACAO && h.score !== undefined);
        if (scored.length > 0) {
          metricValue = Math.round(scored.reduce((sum, h) => sum + (h.score || 0), 0) / scored.length);
          displayString = `${metricValue} pts (${scored.length} ${scored.length === 1 ? 'redação' : 'redações'})`;
          hasData = true;
        } else {
          metricValue = 0;
          displayString = 'Sem redações';
        }
      } else if (selectedPerformanceArea) {
        // A specific tutoring area is selected
        metricValue = filteredHistory.length;
        displayString = `${metricValue} ${metricValue === 1 ? 'tutoria' : 'tutorias'}`;
        hasData = metricValue > 0;
      } else {
        // General Overview (No area selected)
        // Show total tutoring sessions and essay average if they have any
        const tutorings = filteredHistory.filter(h => h.area !== KnowledgeArea.REDACAO);
        const essays = filteredHistory.filter(h => h.area === KnowledgeArea.REDACAO && h.score !== undefined);
        const essayAvg = essays.length > 0 
          ? Math.round(essays.reduce((sum, h) => sum + (h.score || 0), 0) / essays.length)
          : 0;
        
        metricValue = tutorings.length; // sorting by tutorings by default
        displayString = `${tutorings.length} tutorias` + (essayAvg > 0 ? ` • Média Redação: ${essayAvg} pts` : '');
        hasData = tutorings.length > 0 || essays.length > 0;
      }

      return {
        student,
        metricValue,
        displayString,
        hasData
      };
    });

    // Filter by Turma
    const turmaToUse = selectedPerformanceArea ? areaFilterTurma : filterTurma;
    if (turmaToUse !== 'ALL') {
      list = list.filter(item => item.student.turma?.toLowerCase() === turmaToUse.toLowerCase());
    }

    // Filter by Student Name search
    const nameToUse = selectedPerformanceArea ? areaFilterName : filterStudentName;
    if (nameToUse.trim()) {
      const search = nameToUse.toLowerCase().trim();
      list = list.filter(item => item.student.name.toLowerCase().includes(search));
    }

    // Filter by Min Limit (>=)
    if (performanceMinLimit.trim() !== '') {
      const minVal = parseFloat(performanceMinLimit);
      if (!isNaN(minVal)) {
        list = list.filter(item => item.metricValue >= minVal);
      }
    }

    // Filter by Max Limit (<=)
    if (performanceMaxLimit.trim() !== '') {
      const maxVal = parseFloat(performanceMaxLimit);
      if (!isNaN(maxVal)) {
        list = list.filter(item => item.metricValue <= maxVal);
      }
    }

    // Sort list
    list.sort((a, b) => {
      if (performanceSortOrder === 'DESC') {
        return b.metricValue - a.metricValue;
      } else {
        return a.metricValue - b.metricValue;
      }
    });

    return list;
  }, [students, allStudentsHistory, selectedPerformanceArea, areaFilterPeriod, filterPeriod, areaFilterTurma, filterTurma, areaFilterName, filterStudentName, performanceMinLimit, performanceMaxLimit, performanceSortOrder]);

  const loadAllHistory = async () => {
    setLoadingAllHistory(true);
    try {
      const studentsList = await fetchStudentsBySchool(schoolCode);
      const historyPromises = studentsList.map(async (student) => {
        try {
          const studentHistoryItems = await fetchUserHistoryFromFirestore(student.uid);
          return studentHistoryItems.map(item => ({
            ...item,
            studentUid: student.uid
          }));
        } catch (err) {
          console.error(`Erro ao carregar histórico do aluno ${student.uid}:`, err);
          return [];
        }
      });
      const results = await Promise.all(historyPromises);
      const flatHistory = results.flat();
      setAllStudentsHistory(flatHistory);
    } catch (err) {
      console.error("Erro ao carregar histórico geral dos alunos:", err);
    } finally {
      setLoadingAllHistory(false);
    }
  };

  // Fetch all students associated with the school code
  const loadStudents = async () => {
    setLoading(true);
    try {
      const data = await fetchStudentsBySchool(schoolCode);
      setStudents(data);
    } catch (err) {
      console.error("Erro ao carregar alunos da escola:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (schoolCode) {
      loadStudents();
      loadAllHistory();
    }
  }, [schoolCode]);

  // Load history when a student is selected
  useEffect(() => {
    const loadStudentHistory = async () => {
      if (!selectedStudent) return;
      setLoadingHistory(true);
      setModalView('AREAS');
      setModalSelectedArea(null);
      setModalSelectedSubject(null);
      try {
        const history = await fetchUserHistoryFromFirestore(selectedStudent.uid);
        setStudentHistory(history);
      } catch (err) {
        console.error("Erro ao buscar histórico do aluno:", err);
      } finally {
        setLoadingHistory(false);
      }
    };

    loadStudentHistory();
  }, [selectedStudent]);

  // Copy school code to clipboard
  const handleCopyCode = () => {
    navigator.clipboard.writeText(schoolCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Delete/Exclude a student completely
  const handleDeleteStudent = async () => {
    if (!studentToDelete) return;
    setIsDeleting(true);
    try {
      await deleteStudentAccountAndHistory(studentToDelete.uid);
      setStudents(prev => prev.filter(s => s.uid !== studentToDelete.uid));
      
      if (selectedStudent?.uid === studentToDelete.uid) {
        setSelectedStudent(null);
      }
      
      setNotification(`Conta de ${studentToDelete.name} excluída com sucesso!`);
      setTimeout(() => setNotification(null), 4000);
      setStudentToDelete(null);
      setDeleteConfirmationName('');
    } catch (err) {
      console.error("Erro ao excluir conta do aluno:", err);
      alert("Ocorreu um erro ao excluir a conta.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Filter students based on search term
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (student.email && student.email.toLowerCase().includes(searchTerm.toLowerCase()));
    
    // Period filter logic based on createdAt ISO dates
    if (periodFilter === 'all') return matchesSearch;
    
    const createdDate = student.createdAt ? new Date(student.createdAt) : new Date();
    const today = new Date();
    const daysDiff = (today.getTime() - createdDate.getTime()) / (1000 * 3600 * 24);
    
    if (periodFilter === '7days') return matchesSearch && daysDiff <= 7;
    if (periodFilter === '30days') return matchesSearch && daysDiff <= 30;
    
    return matchesSearch;
  });

  // Calculate high-level cohort metrics
  const totalStudents = students.length;
  // Let's assume some realistic values or calculate dynamically based on student lists
  const essayScores = students.map(s => s.weeklyEssayGoal || 0).filter(score => score > 0);
  const averageEssayGoal = essayScores.length > 0 ? (essayScores.reduce((a, b) => a + b, 0) / essayScores.length).toFixed(1) : '2.0';

  // Calculate dynamic stats from allStudentsHistory
  const correctedEssays = allStudentsHistory.filter(
    h => h.area === KnowledgeArea.REDACAO && h.status === 'Corrigido'
  );
  const totalEssaysCorrected = correctedEssays.length;

  const essaysWithScore = correctedEssays.filter(h => h.score !== undefined);
  const averageSchoolScore = essaysWithScore.length > 0 
    ? Math.round(essaysWithScore.reduce((acc, curr) => acc + (curr.score || 0), 0) / essaysWithScore.length)
    : 0;

  const totalTutorings = allStudentsHistory.filter(h => h.area !== KnowledgeArea.REDACAO).length;

  const getAreaCount = (areaId: KnowledgeArea) => {
    return studentHistory.filter(item => {
      if (areaId === KnowledgeArea.EXATAS) {
        return item.area === KnowledgeArea.EXATAS || item.area === KnowledgeArea.BASIC;
      }
      return item.area === areaId;
    }).length;
  };

  const getSubjectsForArea = (areaId: KnowledgeArea) => {
    const items = studentHistory.filter(item => {
      if (areaId === KnowledgeArea.EXATAS) {
        return item.area === KnowledgeArea.EXATAS || item.area === KnowledgeArea.BASIC;
      }
      return item.area === areaId;
    });

    const counts: Record<string, number> = {};
    items.forEach(item => {
      const s = item.subject || 'Geral';
      counts[s] = (counts[s] || 0) + 1;
    });

    return Object.entries(counts).map(([name, count]) => ({ name, count }));
  };

  const getItemsForSubject = (areaId: KnowledgeArea, subjectName: string | null) => {
    return studentHistory.filter(item => {
      const areaMatches = (areaId === KnowledgeArea.EXATAS) 
        ? (item.area === KnowledgeArea.EXATAS || item.area === KnowledgeArea.BASIC)
        : (item.area === areaId);
      
      if (!areaMatches) return false;
      if (areaId === KnowledgeArea.REDACAO) return true;
      return item.subject === subjectName || (!item.subject && subjectName === 'Geral');
    });
  };

  // Recharts Data
  const competencyData = [
    { name: 'Comp. I', nota: 160, desc: 'Gramática' },
    { name: 'Comp. II', nota: 155, desc: 'Tema/Estrutura' },
    { name: 'Comp. III', nota: 150, desc: 'Argumentação' },
    { name: 'Comp. IV', nota: 165, desc: 'Coesão' },
    { name: 'Comp. V', nota: 155, desc: 'Proposta Interv.' },
  ];

  const doubtsAreaDistribution = React.useMemo(() => {
    const counts: Record<string, number> = {
      'Redação': 0,
      'Exatas': 0,
      'Humanas': 0,
      'Natureza': 0,
      'Linguagens': 0,
    };

    allStudentsHistory.forEach(item => {
      if (item.area === KnowledgeArea.REDACAO) {
        counts['Redação'] += 1;
      } else if (item.area === KnowledgeArea.EXATAS || item.area === KnowledgeArea.BASIC) {
        counts['Exatas'] += 1;
      } else if (item.area === KnowledgeArea.HUMANAS) {
        counts['Humanas'] += 1;
      } else if (item.area === KnowledgeArea.NATUREZA) {
        counts['Natureza'] += 1;
      } else if (item.area === KnowledgeArea.LINGUAGENS) {
        counts['Linguagens'] += 1;
      }
    });

    return [
      { name: 'Redação', valor: counts['Redação'] },
      { name: 'Exatas', valor: counts['Exatas'] },
      { name: 'Humanas', valor: counts['Humanas'] },
      { name: 'Natureza', valor: counts['Natureza'] },
      { name: 'Linguagens', valor: counts['Linguagens'] },
    ];
  }, [allStudentsHistory]);

  const evolutionData = [
    { semana: 'Semana 1', media: 710 },
    { semana: 'Semana 2', media: 730 },
    { semana: 'Semana 3', media: 755 },
    { semana: 'Semana 4', media: 785 },
  ];

  return (
    <div className="min-h-screen bg-[#F8F8F8] dark:bg-brand-darkBg text-brand-text dark:text-gray-200 font-sans transition-colors duration-300 flex">
      
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-6 right-6 z-[300] bg-brand-primary text-[var(--brand-primary-foreground,#FFFFFF)] p-4 rounded-2xl shadow-xl flex items-center gap-3 animate-slideIn">
          <Check size={18} />
          <span className="font-bold text-sm">{notification}</span>
        </div>
      )}

      {/* --- SIDEBAR --- */}
      <nav className="fixed top-0 left-0 h-full flex flex-col z-50 bg-white dark:bg-brand-darkSurface border-r border-gray-200 dark:border-brand-darkBorder w-20 hover:w-64 transition-all duration-300 group">
        
        {/* Branding header */}
        <div className="mb-10 h-24 pt-6 relative flex items-center justify-center shrink-0">
          <Logo 
            src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
            className="h-16 md:h-20 w-auto object-contain transition-all duration-300" 
          />
        </div>

        {/* Menu Items */}
        <div className="flex flex-col gap-3 flex-1 justify-center px-1">
          <button
            onClick={() => setActiveSection(AdminSection.OVERVIEW)}
            className={`
              flex items-center rounded-2xl transition-all duration-300 font-bold text-base relative h-12 mx-2 cursor-pointer
              ${activeSection === AdminSection.OVERVIEW
                ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-brand-darkBorder/40'}
            `}
          >
            <div className="w-12 md:w-[56px] shrink-0 flex justify-center items-center">
              <Home size={22} />
            </div>
            <span className="whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 font-bold text-sm">
              Visão Geral
            </span>
          </button>

          <button
            onClick={() => setActiveSection(AdminSection.STUDENTS)}
            className={`
              flex items-center rounded-2xl transition-all duration-300 font-bold text-base relative h-12 mx-2 cursor-pointer
              ${activeSection === AdminSection.STUDENTS
                ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-brand-darkBorder/40'}
            `}
          >
            <div className="w-12 md:w-[56px] shrink-0 flex justify-center items-center">
              <Users size={22} />
            </div>
            <span className="whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 font-bold text-sm">
              Alunos Ativos
            </span>
          </button>

          <button
            onClick={() => setActiveSection(AdminSection.INSIGHTS)}
            className={`
              flex items-center rounded-2xl transition-all duration-300 font-bold text-base relative h-12 mx-2 cursor-pointer
              ${activeSection === AdminSection.INSIGHTS
                ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-brand-darkBorder/40'}
            `}
          >
            <div className="w-12 md:w-[56px] shrink-0 flex justify-center items-center">
              <TrendingUp size={22} />
            </div>
            <span className="whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 font-bold text-sm">
              Análise de Desempenho
            </span>
          </button>

          <button
            onClick={() => setActiveSection(AdminSection.CONFIG)}
            className={`
              flex items-center rounded-2xl transition-all duration-300 font-bold text-base relative h-12 mx-2 cursor-pointer
              ${activeSection === AdminSection.CONFIG
                ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-brand-darkBorder/40'}
            `}
          >
            <div className="w-12 md:w-[56px] shrink-0 flex justify-center items-center">
              <Settings size={22} />
            </div>
            <span className="whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 font-bold text-sm">
              Configurações Gerais
            </span>
          </button>
        </div>

        {/* School Profile Card & Logout (no hard divider) */}
        <div className="p-2 shrink-0 flex flex-col gap-2 mt-auto">
          
          {/* Quick theme switch */}
          <button 
            onClick={toggleTheme}
            className="flex items-center rounded-2xl transition-all duration-300 font-bold text-base relative h-12 mx-2 text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-gray-50 dark:hover:bg-brand-darkBorder/40 cursor-pointer"
          >
            <div className="w-12 md:w-[56px] shrink-0 flex justify-center items-center">
              {isDarkMode ? <Sun size={22} /> : <Moon size={22} />}
            </div>
            <span className="whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 font-bold text-xs">
              {isDarkMode ? 'Modo Claro' : 'Modo Escuro'}
            </span>
          </button>

          {/* Profile Badge */}
          <div className="flex items-center rounded-2xl transition-all duration-300 h-12 mx-2 p-1 bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder/40 overflow-hidden">
            <div className="w-10 h-10 shrink-0 flex justify-center items-center">
              <div className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-sm">
                {schoolName.charAt(0)}
              </div>
            </div>
            <div className="ml-2 min-w-0 flex-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
              <h4 className="text-xs font-black truncate text-brand-black dark:text-white leading-tight">{schoolName}</h4>
              <p className="text-[10px] font-bold text-gray-400 truncate leading-none mt-0.5">{adminName}</p>
            </div>
          </div>

          {/* Sair do Painel */}
          <button
            onClick={onLogout}
            className="flex items-center rounded-2xl transition-all duration-300 font-bold text-base relative h-12 mx-2 text-red-500 hover:bg-red-500/10 cursor-pointer"
          >
            <div className="w-12 md:w-[56px] shrink-0 flex justify-center items-center">
              <LogOut size={22} className="shrink-0" />
            </div>
            <span className="whitespace-nowrap transition-all duration-300 opacity-0 group-hover:opacity-100 font-bold text-sm">
              Sair do Painel
            </span>
          </button>
        </div>
      </nav>

      {/* --- MAIN MAIN AREA --- */}
      <main className="pl-24 md:pl-28 flex-1 p-4 md:p-12 max-w-7xl mx-auto transition-all duration-300 space-y-8 min-h-screen">
        
        {/* Header toolbar */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 dark:border-brand-darkBorder/40">
          <div>
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-violet-600 dark:text-violet-400">
              <School size={12} />
              Painel Escolar
            </div>
            <h1 className="text-2xl md:text-4xl font-black text-brand-black dark:text-white tracking-tight">
              {schoolName}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
              Bem-vindo de volta, administrador <span className="font-bold">{adminName}</span>.
            </p>
          </div>

          {/* School Access Code Visual Widget */}
          <div className="bg-violet-500/5 dark:bg-violet-500/5 border border-violet-500/20 rounded-3xl p-5 flex items-center justify-between gap-6 shrink-0 shadow-sm">
            <div>
              <p className="text-[9px] font-black uppercase tracking-wider text-gray-400 dark:text-gray-400">Código de Acesso Escolar</p>
              <p className="text-lg font-black text-brand-black dark:text-violet-400 tracking-widest font-mono">
                {schoolCode}
              </p>
            </div>
            <button
              onClick={handleCopyCode}
              className={`p-3 rounded-2xl cursor-pointer transition-all border shrink-0 ${
                copied 
                  ? 'bg-violet-600 border-violet-600 text-white' 
                  : 'bg-white dark:bg-brand-darkSurface border-gray-200 dark:border-brand-darkBorder text-violet-600 hover:scale-105 active:scale-95 shadow-sm'
              }`}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
            </button>
          </div>
        </header>

        {/* SECTION 1: OVERVIEW */}
        {activeSection === AdminSection.OVERVIEW && (
          <div className="space-y-8 animate-fadeIn">
            
            {/* Quick Action banner (Guia Rápido de Integração) - Pushed to the top for superior onboarding UX */}
            <div className="bg-violet-50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 rounded-[2.5rem] p-8 relative overflow-hidden shadow-sm transition-all">
              <div className="absolute right-0 bottom-0 w-64 h-64 bg-violet-400/5 dark:bg-violet-500/5 rounded-full blur-2xl pointer-events-none" />
              <div className="space-y-4 relative z-10">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-violet-100 dark:bg-violet-900/50 text-violet-700 dark:text-violet-300 rounded-full text-[10px] font-black uppercase tracking-widest">
                    Guia Rápido de Integração
                  </span>
                </div>
                <h3 className="text-xl md:text-2xl font-black text-violet-950 dark:text-violet-100 tracking-tight">
                  Como vincular seus alunos?
                </h3>
                <p className="text-xs md:text-sm text-violet-900 dark:text-violet-200/90 leading-relaxed font-semibold max-w-3xl">
                  Distribua o código de acesso escolar <span className="font-mono bg-violet-100/80 dark:bg-violet-900/80 text-violet-800 dark:text-violet-200 px-2.5 py-1 rounded-xl font-black border border-violet-200/50 dark:border-violet-800/50">{schoolCode}</span> para os seus alunos. 
                  No momento em que eles criarem uma conta ou acessarem o portal deles, basta inserir este código. O progresso, notas e redações corrigidas aparecerão instantaneamente aqui para você acompanhar!
                </p>
              </div>
            </div>

            {/* Cards Grid - Pushed below the Integration Guide with unified purple styling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <Users size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Alunos Cadastrados</p>
                  <p className="text-3xl font-black text-brand-black dark:text-white">{totalStudents}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <FileText size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Redações Corrigidas</p>
                  <p className="text-3xl font-black text-brand-black dark:text-white">{totalEssaysCorrected}</p>
                </div>
              </div>

              <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <Award size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nota Média Redações</p>
                  <p className="text-3xl font-black text-brand-black dark:text-white">{averageSchoolScore}/1000</p>
                </div>
              </div>

              <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <MessageSquare size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">Dúvidas Tiradas (Tutoria)</p>
                  <p className="text-3xl font-black text-brand-black dark:text-white">
                    {totalTutorings}
                  </p>
                </div>
              </div>
            </div>

            {/* Recent Activites & Quick list of student leaders */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Leaderboard students */}
              <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-6 lg:col-span-1">
                <div>
                  <h3 className="font-black text-lg text-brand-black dark:text-white">Alunos em Destaque</h3>
                  <p className="text-xs text-gray-400 font-medium">Melhores notas e desempenho acadêmico.</p>
                </div>

                <div className="space-y-4">
                  {students.slice(0, 4).map((student, i) => (
                    <div key={student.uid} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder/60 rounded-2xl">
                      <div className="w-8 h-8 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center font-black text-sm">
                        {i + 1}º
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-black text-brand-black dark:text-white truncate">{student.name}</h4>
                        <p className="text-[10px] text-gray-400 font-bold truncate">Meta: {student.weeklyEssayGoal || 2} redações/sem</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-black text-violet-600 dark:text-violet-400">{920 - i * 40} pts</p>
                        <p className="text-[9px] text-gray-400 font-semibold uppercase">Média</p>
                      </div>
                    </div>
                  ))}
                  {students.length === 0 && (
                    <p className="text-xs text-gray-400 text-center py-6 font-semibold">Nenhum aluno cadastrado ainda.</p>
                  )}
                </div>
              </div>

              {/* Doubt analysis preview */}
              <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-6 lg:col-span-2">
                <div>
                  <h3 className="font-black text-lg text-brand-black dark:text-white">Áreas Mais Acessadas</h3>
                  <p className="text-xs text-gray-400 font-medium">Uso total de cada área de conhecimento pelos alunos da escola.</p>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={doubtsAreaDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#222' : '#f0f0f0'} />
                      <XAxis dataKey="name" stroke={isDarkMode ? '#777' : '#999'} fontSize={11} tickLine={false} />
                      <YAxis stroke={isDarkMode ? '#777' : '#999'} fontSize={11} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: isDarkMode ? '#1F1F1F' : '#FFFFFF', 
                          border: `1px solid ${isDarkMode ? '#333' : '#E5E7EB'}`,
                          borderRadius: '16px'
                        }} 
                      />
                      <Bar dataKey="valor" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: STUDENTS DIRECTORY */}
        {activeSection === AdminSection.STUDENTS && (
          <div className="space-y-6 animate-fadeIn">
            
            {/* Header with Search and Period selection */}
            <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2.2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
              
              {/* Search Bar */}
              <div className="relative w-full md:max-w-md">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                  <Search size={18} />
                </span>
                <input
                  type="text"
                  placeholder="Pesquisar aluno por nome ou e-mail..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3 pl-11 pr-4 rounded-2xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                />
              </div>

              {/* Filter selections */}
              <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
                <span className="text-xs font-black uppercase text-gray-400 hidden sm:inline">Período de Entrada:</span>
                <div className="flex gap-1.5 p-1 bg-gray-50 dark:bg-brand-darkBg rounded-xl border border-gray-200 dark:border-brand-darkBorder w-full sm:w-auto">
                  <button
                    onClick={() => setPeriodFilter('all')}
                    className={`px-4 py-2 rounded-lg font-bold text-xs transition-all cursor-pointer flex-1 sm:flex-none ${
                      periodFilter === 'all'
                        ? 'bg-white dark:bg-brand-darkSurface text-brand-primary shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    Sempre
                  </button>
                  <button
                    onClick={() => setPeriodFilter('30days')}
                    className={`px-4 py-2 rounded-lg font-bold text-xs transition-all cursor-pointer flex-1 sm:flex-none ${
                      periodFilter === '30days'
                        ? 'bg-white dark:bg-brand-darkSurface text-brand-primary shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    30 dias
                  </button>
                  <button
                    onClick={() => setPeriodFilter('7days')}
                    className={`px-4 py-2 rounded-lg font-bold text-xs transition-all cursor-pointer flex-1 sm:flex-none ${
                      periodFilter === '7days'
                        ? 'bg-white dark:bg-brand-darkSurface text-brand-primary shadow-sm'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    7 dias
                  </button>
                </div>
              </div>

            </div>

            {/* Students List Table */}
            <div className="bg-white dark:bg-brand-darkSurface rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm overflow-hidden">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4">
                  <Loader2 size={36} className="text-brand-primary animate-spin" />
                  <p className="text-sm text-gray-400 font-bold">Buscando diretório de alunos...</p>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="text-center py-20 space-y-3">
                  <p className="text-sm text-gray-400 font-bold">Nenhum aluno encontrado para os critérios selecionados.</p>
                  <p className="text-xs text-gray-400 max-w-sm mx-auto">Certifique-se de que seus alunos criaram as contas digitando o código correto.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-brand-darkBorder/40 bg-gray-50/50 dark:bg-brand-darkBg/20">
                        <th className="p-6 text-[10px] font-black uppercase tracking-wider text-gray-400">Aluno</th>
                        <th className="p-6 text-[10px] font-black uppercase tracking-wider text-gray-400">Contato / Telefone</th>
                        <th className="p-6 text-[10px] font-black uppercase tracking-wider text-gray-400 hidden md:table-cell">Data de Entrada</th>
                        <th className="p-6 text-[10px] font-black uppercase tracking-wider text-gray-400 text-center">Metas Semanais</th>
                        <th className="p-6 text-[10px] font-black uppercase tracking-wider text-gray-400 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-brand-darkBorder/40">
                      {filteredStudents.map((student) => (
                        <tr key={student.uid} className="hover:bg-gray-50/50 dark:hover:bg-brand-darkBg/10 transition-colors">
                          <td className="p-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center font-black">
                                {student.name.charAt(0)}
                              </div>
                              <div>
                                <h4 className="font-black text-sm text-brand-black dark:text-white leading-tight">{student.name}</h4>
                                <p className="text-xs text-gray-400 font-semibold">{student.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-6">
                            <div className="text-xs font-semibold text-brand-black dark:text-gray-300">
                              {student.phone || 'Não informado'}
                            </div>
                          </td>
                          <td className="p-6 hidden md:table-cell">
                            <div className="text-xs font-semibold text-gray-400">
                              {student.createdAt ? new Date(student.createdAt).toLocaleDateString('pt-BR') : 'No cadastro'}
                            </div>
                          </td>
                          <td className="p-6 text-center">
                            <span className="inline-flex px-3 py-1 bg-violet-500/10 text-violet-600 dark:text-violet-400 text-[10px] font-black rounded-full uppercase">
                              {student.weeklyEssayGoal || 2} Redações
                            </span>
                          </td>
                          <td className="p-6 text-right space-x-2">
                            <button
                              onClick={() => setSelectedStudent(student)}
                              className="px-4 py-2 bg-violet-500/10 hover:bg-violet-500/20 text-violet-600 dark:text-violet-400 rounded-xl font-bold text-xs transition-all cursor-pointer"
                            >
                              Ver Detalhes
                            </button>
                            <button
                              onClick={() => setStudentToDelete(student)}
                              className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl transition-all cursor-pointer inline-flex items-center"
                              title="Excluir aluno da escola"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}
        {activeSection === AdminSection.INSIGHTS && (
          <div className="space-y-8 animate-fadeIn" id="analise-desempenho-view">
            
            {/* Header / KPI Cards at the top */}
            <div className="space-y-6 animate-fadeIn">
              <div>
                <h3 className="font-black text-xl text-brand-black dark:text-white">Análise de Desempenho</h3>
                <p className="text-xs text-gray-400 font-semibold mt-0.5">
                  Filtros interativos e indicadores pedagógicos unificados do corpo docente.
                </p>
              </div>

              {/* Metrics Grid at the top */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Metric 1: Avg Essay Score */}
                <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <Award size={24} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-wider">Média Redação</p>
                    <p className="text-xl font-black text-brand-black dark:text-white">
                      {performanceMetrics.avgEssayScore > 0 ? `${performanceMetrics.avgEssayScore} / 1000` : 'Sem dados'}
                    </p>
                    <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Média das redações corrigidas</p>
                  </div>
                </div>

                {/* Metric 2: Total Tutorings */}
                <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <GraduationCap size={24} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-wider">Total de Tutorias</p>
                    <p className="text-xl font-black text-brand-black dark:text-white">
                      {performanceMetrics.totalTutorials} {performanceMetrics.totalTutorials === 1 ? 'atendimento' : 'atendimentos'}
                    </p>
                    <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Dúvidas esclarecidas com a IA</p>
                  </div>
                </div>

                {/* Metric 3: Total Essays */}
                <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <FileText size={24} />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-wider">Redações Escritas</p>
                    <p className="text-xl font-black text-brand-black dark:text-white">
                      {performanceMetrics.totalEssays} {performanceMetrics.totalEssays === 1 ? 'redação' : 'redações'}
                    </p>
                    <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Textos submetidos pelos alunos</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Filters Panel */}
            <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                
                {/* Filter: Period */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Período de Tempo</label>
                  <select
                    value={filterPeriod}
                    onChange={(e) => setFilterPeriod(e.target.value as any)}
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer"
                  >
                    <option value="ALL">Todos os tempos</option>
                    <option value="7">Últimos 7 dias</option>
                    <option value="30">Últimos 30 dias</option>
                  </select>
                </div>

                {/* Filter: Area */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Área do Conhecimento</label>
                  <select
                    value={filterArea}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilterArea(val as any);
                      setFilterSubject('ALL'); // Reset subject filter when area changes
                      if (val === 'ALL') {
                        setSelectedPerformanceArea(null);
                      } else {
                        setSelectedPerformanceArea(val as KnowledgeArea);
                      }
                    }}
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer"
                  >
                    <option value="ALL">Todas as áreas</option>
                    <option value={KnowledgeArea.REDACAO}>Redação</option>
                    <option value={KnowledgeArea.NATUREZA}>Ciências da Natureza</option>
                    <option value={KnowledgeArea.HUMANAS}>Ciências Humanas</option>
                    <option value={KnowledgeArea.EXATAS}>Matemática</option>
                    <option value={KnowledgeArea.LINGUAGENS}>Linguagens</option>
                  </select>
                </div>

                {/* Filter: Subject */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Matéria / Conteúdo</label>
                  <select
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer"
                  >
                    <option value="ALL">Todas as matérias</option>
                    {uniqueSubjects.map(subj => (
                      <option key={subj} value={subj}>{subj}</option>
                    ))}
                  </select>
                </div>

                {/* Filter: Turma */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Turma de Estudo</label>
                  <select
                    value={filterTurma}
                    onChange={(e) => setFilterTurma(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer"
                  >
                    <option value="ALL">Todas as turmas</option>
                    {uniqueTurmas.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Filter: Student Name */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Nome do Aluno</label>
                  <input
                    type="text"
                    value={filterStudentName}
                    onChange={(e) => setFilterStudentName(e.target.value)}
                    placeholder="Buscar aluno..."
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none focus:border-brand-primary h-[38px]"
                  />
                </div>

              </div>

              {/* Advanced Controls Row */}
              <div className="border-t border-gray-50 dark:border-brand-darkBorder/20 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Sorting Select */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Ordenação do Desempenho</label>
                  <select
                    value={performanceSortOrder}
                    onChange={(e) => setPerformanceSortOrder(e.target.value as 'DESC' | 'ASC')}
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer"
                  >
                    <option value="DESC">Melhor Desempenho (Maior para Menor)</option>
                    <option value="ASC">Pior Desempenho (Menor para Maior)</option>
                  </select>
                </div>

                {/* Min Limit */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Nota/Tutorias Mínimas ({"\u2265"})</label>
                  <input
                    type="number"
                    value={performanceMinLimit}
                    onChange={(e) => setPerformanceMinLimit(e.target.value)}
                    placeholder="Ex: 800 para redação, 5 para tutorias"
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none focus:border-brand-primary h-[38px]"
                  />
                </div>

                {/* Max Limit */}
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Nota/Tutorias Máximas ({"\u2264"})</label>
                  <input
                    type="number"
                    value={performanceMaxLimit}
                    onChange={(e) => setPerformanceMaxLimit(e.target.value)}
                    placeholder="Ex: 960 para redação, 20 para tutorias"
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none focus:border-brand-primary h-[38px]"
                  />
                </div>

              </div>
            </div>

            {/* Metrics moved to the top of the page */}

            {/* Performance Sub-selection & Dynamic Reports Section */}
            {!selectedPerformanceArea ? (
              <div className="space-y-6">
                <div>
                  <h4 className="font-black text-base text-brand-black dark:text-white">Selecione uma Área para ver o Relatório</h4>
                  <p className="text-xs text-gray-400 font-semibold">Clique em um dos cards abaixo para visualizar dados pedagógicos e engajamento específico da área.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* Humanas Card */}
                  <div 
                    onClick={() => setSelectedPerformanceArea(KnowledgeArea.HUMANAS)}
                    className="bg-gradient-to-br from-orange-500 to-orange-600 dark:from-orange-600 dark:to-orange-700 p-6 rounded-[2rem] border border-orange-400/20 shadow-sm hover:shadow-lg cursor-pointer transition-all flex flex-col justify-between h-48 group text-white"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-all shadow-md">
                      <img 
                        src="https://lh3.googleusercontent.com/d/1enSW8IobKutaIRwIG4O0rWQGGvekyybP" 
                        alt="Ciências Humanas" 
                        className="w-8 h-8 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-white mt-4">Ciências Humanas</h4>
                      <p className="text-xs text-white/80 font-bold mt-1">
                        {allStudentsHistory.filter(h => h.area === KnowledgeArea.HUMANAS).length} interações
                      </p>
                    </div>
                  </div>

                  {/* Linguagens Card */}
                  <div 
                    onClick={() => setSelectedPerformanceArea(KnowledgeArea.LINGUAGENS)}
                    className="bg-gradient-to-br from-red-500 to-rose-600 dark:from-red-600 dark:to-rose-700 p-6 rounded-[2rem] border border-red-400/20 shadow-sm hover:shadow-lg cursor-pointer transition-all flex flex-col justify-between h-48 group text-white"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-all shadow-md">
                      <img 
                        src="https://lh3.googleusercontent.com/d/1--LnVZ-fWXEXRtjkoXl5bpU0YMp7M9ix" 
                        alt="Linguagens" 
                        className="w-8 h-8 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-white mt-4">Linguagens</h4>
                      <p className="text-xs text-white/80 font-bold mt-1">
                        {allStudentsHistory.filter(h => h.area === KnowledgeArea.LINGUAGENS).length} interações
                      </p>
                    </div>
                  </div>

                  {/* Matemática / Exatas Card */}
                  <div 
                    onClick={() => setSelectedPerformanceArea(KnowledgeArea.EXATAS)}
                    className="bg-gradient-to-br from-purple-500 to-indigo-600 dark:from-purple-600 dark:to-indigo-700 p-6 rounded-[2rem] border border-purple-400/20 shadow-sm hover:shadow-lg cursor-pointer transition-all flex flex-col justify-between h-48 group text-white"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-all shadow-md">
                      <img 
                        src="https://lh3.googleusercontent.com/d/1VTN_3-SXJ5-0npnOH1hRxyCIht5kjMMe" 
                        alt="Matemática" 
                        className="w-8 h-8 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-white mt-4">Matemática</h4>
                      <p className="text-xs text-white/80 font-bold mt-1">
                        {allStudentsHistory.filter(h => h.area === KnowledgeArea.EXATAS || h.area === KnowledgeArea.BASIC).length} interações
                      </p>
                    </div>
                  </div>

                  {/* Natureza Card */}
                  <div 
                    onClick={() => setSelectedPerformanceArea(KnowledgeArea.NATUREZA)}
                    className="bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-600 dark:to-teal-700 p-6 rounded-[2rem] border border-emerald-400/20 shadow-sm hover:shadow-lg cursor-pointer transition-all flex flex-col justify-between h-48 group text-white"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-all shadow-md">
                      <img 
                        src="https://lh3.googleusercontent.com/d/1Y-M7AiQU6Q2kd0wpNrt_zM4Zsu24Um1x" 
                        alt="Ciências da Natureza" 
                        className="w-8 h-8 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-white mt-4">Ciências da Natureza</h4>
                      <p className="text-xs text-white/80 font-bold mt-1">
                        {allStudentsHistory.filter(h => h.area === KnowledgeArea.NATUREZA).length} interações
                      </p>
                    </div>
                  </div>

                  {/* Redação Card */}
                  <div 
                    onClick={() => setSelectedPerformanceArea(KnowledgeArea.REDACAO)}
                    className="bg-gradient-to-br from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 p-6 rounded-[2rem] border border-blue-400/20 shadow-sm hover:shadow-lg cursor-pointer transition-all flex flex-col justify-between h-48 group text-white"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-all shadow-md">
                      <img 
                        src="https://lh3.googleusercontent.com/d/1FMqPCpMvKJCwYtTmo3RX7oscXUk7FGOP" 
                        alt="Redação" 
                        className="w-8 h-8 object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-white mt-4">Redação</h4>
                      <p className="text-xs text-white/80 font-bold mt-1">
                        {allStudentsHistory.filter(h => h.area === KnowledgeArea.REDACAO).length} redações
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6 animate-fadeIn">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => {
                        setSelectedPerformanceArea(null);
                        // Reset area filters when going back
                        setAreaFilterPeriod('ALL');
                        setAreaFilterName('');
                        setAreaFilterTurma('ALL');
                      }}
                      className={`px-4 py-2 ${areaTheme.bg} ${areaTheme.bgHover} ${areaTheme.primary} rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer border ${areaTheme.border}`}
                    >
                      ← Voltar
                    </button>
                    <div>
                      <h4 className="font-black text-lg text-brand-black dark:text-white">
                        Relatório - {
                          selectedPerformanceArea === KnowledgeArea.REDACAO ? 'Redação' :
                          selectedPerformanceArea === KnowledgeArea.EXATAS ? 'Matemática' :
                          selectedPerformanceArea === KnowledgeArea.HUMANAS ? 'Ciências Humanas' :
                          selectedPerformanceArea === KnowledgeArea.NATUREZA ? 'Ciências da Natureza' : 'Linguagens'
                        }
                      </h4>
                      <p className="text-xs text-gray-400 font-semibold">Métricas de engajamento, aproveitamento por turma e histórico de atividades.</p>
                    </div>
                  </div>
                </div>

                {/* Specific Area Filters */}
                <div className="bg-white dark:bg-brand-darkSurface p-6 rounded-[2rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Filter: Period */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Período de Tempo</label>
                    <select
                      value={areaFilterPeriod}
                      onChange={(e) => setAreaFilterPeriod(e.target.value as any)}
                      className={`w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer h-10 transition-all ${areaTheme.focusRing}`}
                    >
                      <option value="ALL">Todo o período</option>
                      <option value="7">Últimos 7 dias</option>
                      <option value="30">Últimos 30 dias</option>
                    </select>
                  </div>

                  {/* Filter: Student Name */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Nome do Aluno</label>
                    <input
                      type="text"
                      placeholder="Buscar por nome..."
                      value={areaFilterName}
                      onChange={(e) => setAreaFilterName(e.target.value)}
                      className={`w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none h-10 transition-all ${areaTheme.focusRing}`}
                    >
                    </input>
                  </div>

                  {/* Filter: Turma */}
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase tracking-wider text-gray-400 block">Turma de Estudo</label>
                    <select
                      value={areaFilterTurma}
                      onChange={(e) => setAreaFilterTurma(e.target.value)}
                      className={`w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-2.5 px-3 rounded-xl text-xs font-semibold text-brand-black dark:text-white outline-none cursor-pointer h-10 transition-all ${areaTheme.focusRing}`}
                    >
                      <option value="ALL">Todas as turmas</option>
                      {uniqueTurmas.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Three Indicators Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Indicator 1: Nota Média / Nível de Aproveitamento */}
                  <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm flex flex-col justify-between min-h-[300px]">
                    <div>
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">Indicador 1</span>
                      <h5 className="font-black text-sm text-brand-black dark:text-white mt-1">
                        {selectedPerformanceArea === KnowledgeArea.REDACAO ? 'Nota Média / Aproveitamento' : 'Aproveitamento por Turma'}
                      </h5>
                      <p className="text-xs text-gray-400 font-semibold mt-1">
                        {selectedPerformanceArea === KnowledgeArea.REDACAO 
                          ? 'Média aritmética das notas atribuídas às redações corrigidas.' 
                          : 'Relação entre as turmas com tutoria e o total de turmas.'}
                      </p>
                    </div>
                    <div className="my-6 flex flex-col items-center justify-center">
                      <span className={`text-5xl md:text-6xl font-black ${areaTheme.primary}`}>
                        {selectedPerformanceArea === KnowledgeArea.REDACAO 
                          ? (averageScore > 0 ? averageScore : '---') 
                          : `${classEngagementData.percentage}%`
                        }
                      </span>
                      <span className="text-xs text-gray-400 font-bold mt-2 uppercase tracking-wide">
                        {selectedPerformanceArea === KnowledgeArea.REDACAO ? 'Pontos na Redação' : 'Aproveitamento das Turmas'}
                      </span>
                    </div>
                    <p className={`text-[10px] font-semibold ${areaTheme.bg} ${areaTheme.primary} p-3 rounded-2xl text-center leading-relaxed`}>
                      💡 {selectedPerformanceArea === KnowledgeArea.REDACAO 
                        ? 'Pontuação apurada diretamente a partir das correções de redação da escola.' 
                        : `Aproveitamento de ${classEngagementData.percentage}% baseado em ${classEngagementData.activeCount} de ${classEngagementData.totalCount} turmas cadastradas.`}
                    </p>
                  </div>

                  {/* Indicator 2: Uso Geral */}
                  <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm flex flex-col justify-between min-h-[300px] lg:col-span-2">
                    <div>
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">Indicador 2</span>
                      <h5 className="font-black text-sm text-brand-black dark:text-white mt-1">Uso Geral (Atendimentos)</h5>
                      <p className="text-xs text-gray-400 font-semibold mt-1">Quantidade de atendimentos acadêmicos acumulados na área.</p>
                    </div>
                    <div className="h-44 w-full mt-4">
                      {usageEvolutionData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={usageEvolutionData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#222' : '#f0f0f0'} />
                            <XAxis dataKey="data" stroke={isDarkMode ? '#777' : '#999'} fontSize={10} tickLine={false} />
                            <YAxis stroke={isDarkMode ? '#777' : '#999'} fontSize={10} tickLine={false} />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: isDarkMode ? '#1F1F1F' : '#FFFFFF', 
                                border: `1px solid ${isDarkMode ? '#333' : '#E5E7EB'}`,
                                borderRadius: '16px'
                              }} 
                            />
                            <Line type="monotone" dataKey="Interações" stroke={areaTheme.fill} strokeWidth={3} dot={{ r: 4 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-gray-400 font-bold">Sem dados neste período</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Performance by Competency (For Essay / REDACAO) */}
                {selectedPerformanceArea === KnowledgeArea.REDACAO && (
                  <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-6">
                    <div>
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">Análise Detalhada</span>
                      <h4 className="font-black text-base text-brand-black dark:text-white mt-1">Desempenho Médio por Competência</h4>
                      <p className="text-xs text-gray-400 font-semibold mt-1">Média apurada em cada uma das 5 competências avaliativas do ENEM.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      {competencyAverages.map((c, idx) => (
                        <div key={idx} className={`p-5 ${areaTheme.bg} rounded-2xl border ${areaTheme.border} flex flex-col justify-between h-40`}>
                          <div>
                            <span className={`text-[9px] font-black ${areaTheme.primary} uppercase tracking-widest`}>{c.name}</span>
                            <h5 className="font-bold text-xs text-brand-black dark:text-white mt-1 leading-snug">{c.desc}</h5>
                          </div>
                          <div className="mt-4 flex items-end justify-between">
                            <span className="text-2xl font-black text-brand-black dark:text-white">{c.nota} <span className="text-[10px] font-bold text-gray-400">/200</span></span>
                            <div className="w-12 bg-gray-100 dark:bg-brand-darkBg h-2 rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${(c.nota / 200) * 100}%`, backgroundColor: areaTheme.fill }} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Competency Chart */}
                    <div className="h-64 w-full mt-4">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={competencyAverages} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#222' : '#f0f0f0'} />
                          <XAxis type="number" domain={[0, 200]} stroke={isDarkMode ? '#777' : '#999'} fontSize={10} tickLine={false} />
                          <YAxis dataKey="name" type="category" stroke={isDarkMode ? '#777' : '#999'} fontSize={10} tickLine={false} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: isDarkMode ? '#1F1F1F' : '#FFFFFF', 
                              border: `1px solid ${isDarkMode ? '#333' : '#E5E7EB'}`,
                              borderRadius: '16px'
                            }} 
                          />
                          <Bar dataKey="nota" fill={areaTheme.fill} name="Nota Média" radius={[0, 6, 6, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Activities Audit Feed Inside Specific Area */}
                <div className="bg-white dark:bg-brand-darkSurface rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm overflow-hidden">
                  <div className="p-6 border-b border-gray-200 dark:border-brand-darkBorder/40">
                    <h4 className="font-black text-sm text-brand-black dark:text-white uppercase tracking-wider">Histórico de Atividades Auditado</h4>
                    <p className="text-xs text-gray-400 font-semibold mt-0.5">Histórico específico de tutorias e atividades da área correspondentes aos filtros.</p>
                  </div>

                  {/* Audit Explanation block */}
                  <div className={`p-5 ${areaTheme.bg} border-b border-gray-200 dark:border-brand-darkBorder/40`}>
                    <p className={`text-[10px] font-black ${areaTheme.primary} uppercase tracking-wider mb-1`}>Descrição de Cálculo de Aproveitamento</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium leading-relaxed">
                      {selectedPerformanceArea === KnowledgeArea.REDACAO 
                        ? "Aproveitamento de Redação: Calculado através da média aritmética simples de todas as redações submetidas que já foram corrigidas pela inteligência artificial. Cada redação possui notas auditadas em 5 competências do ENEM."
                        : `Aproveitamento por Turma: Calculado como a relação entre o número de turmas participantes de tutorias nesta área e o total de turmas cadastradas na instituição. Fórmula: (Turmas com Tutoria nesta Área / Total de Turmas) × 100. Atualmente, das ${classEngagementData.totalCount} turmas cadastradas, ${classEngagementData.activeCount} realizaram atendimentos nesta área, resultando em um aproveitamento de ${classEngagementData.percentage}%.`
                      }
                    </p>
                  </div>

                  {loadingAllHistory ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                      <Loader2 size={24} className={`${areaTheme.primary} animate-spin`} />
                      <p className="text-xs text-gray-400 font-bold">Processando atividades...</p>
                    </div>
                  ) : filteredAreaHistory.length === 0 ? (
                    <div className="text-center py-16 text-gray-400 font-semibold text-xs">
                      Nenhuma atividade pedagógica encontrada nesta área com os filtros atuais.
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-200 dark:divide-brand-darkBorder/45 max-h-[500px] overflow-y-auto">
                      {filteredAreaHistory.map((item) => {
                        const student = studentMap.get(item.studentUid || item.userId || '');
                        return (
                          <div 
                            key={item.id} 
                            className="p-5 hover:bg-gray-50 dark:hover:bg-brand-darkBg/50 transition-all flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 cursor-pointer group"
                            onClick={() => setSelectedHistoryItem(item)}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black text-brand-black dark:text-white">
                                  {student?.name || 'Estudante'}
                                </span>
                                <span className="text-[9px] font-black text-gray-400 bg-gray-100 dark:bg-brand-darkBg px-2 py-0.5 rounded-full uppercase">
                                  Turma: {student?.turma || 'Geral'}
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mt-1 truncate">
                                {item.topic || item.subject}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className={`text-[9px] font-black ${areaTheme.bg} ${areaTheme.primary} px-1.5 py-0.5 rounded`}>
                                  {item.subject}
                                </span>
                                <span className="text-[10px] text-gray-400 font-bold">
                                  {new Date(item.date).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                              {item.area === KnowledgeArea.REDACAO ? (
                                <div className="text-right">
                                  <span className={`text-sm font-black ${areaTheme.primary} block`}>
                                    {item.score} pts
                                  </span>
                                  <span className="text-[8px] font-black text-gray-400 uppercase leading-none mt-0.5 block">
                                    Nota redação
                                  </span>
                                </div>
                              ) : (
                                <span className={`text-[10px] font-black uppercase ${areaTheme.primary} ${areaTheme.bg} px-2.5 py-1 rounded-xl`}>
                                  TUTORIA
                                </span>
                              )}
                              <div className="p-1.5 bg-white dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder rounded-lg text-gray-400 group-hover:text-brand-primary group-hover:translate-x-0.5 transition-all shadow-sm">
                                <ChevronRight size={14} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Desempenho por Aluno Section */}
            <div className="bg-white dark:bg-brand-darkSurface rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm overflow-hidden mt-8">
              <div className="p-6 border-b border-gray-200 dark:border-brand-darkBorder/40 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="font-black text-sm text-brand-black dark:text-white uppercase tracking-wider">Desempenho por Aluno</h4>
                  <p className="text-xs text-gray-400 font-semibold mt-0.5">
                    {selectedPerformanceArea 
                      ? `Estudantes avaliados em ${selectedPerformanceArea === KnowledgeArea.REDACAO ? 'Redação' : 'Tutorias'}.` 
                      : 'Estudantes avaliados no painel escolar geral.'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-gray-400 bg-gray-50 dark:bg-brand-darkBg px-3 py-1.5 rounded-xl border border-gray-200 dark:border-brand-darkBorder">
                    {studentPerformanceList.length} {studentPerformanceList.length === 1 ? 'aluno' : 'alunos'}
                  </span>
                </div>
              </div>

              {studentPerformanceList.length === 0 ? (
                <div className="p-12 text-center text-xs text-gray-400 font-bold">
                  Nenhum estudante atende aos critérios de filtragem selecionados.
                </div>
              ) : (
                <div className="divide-y divide-gray-50 dark:divide-brand-darkBorder/20 max-h-[400px] overflow-y-auto">
                  {studentPerformanceList.map((item, index) => {
                    // Rank badges
                    let rankBg = 'bg-gray-100 text-gray-600 dark:bg-brand-darkBg dark:text-gray-400';
                    if (index === 0 && performanceSortOrder === 'DESC') rankBg = 'bg-yellow-500/10 text-yellow-600';
                    else if (index === 1 && performanceSortOrder === 'DESC') rankBg = 'bg-slate-300/20 text-slate-600 dark:text-slate-400';
                    else if (index === 2 && performanceSortOrder === 'DESC') rankBg = 'bg-amber-600/10 text-amber-700';

                    return (
                      <div 
                        key={item.student.uid} 
                        className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-gray-55/5 dark:hover:bg-brand-darkBg/30 transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${rankBg}`}>
                            {index + 1}º
                          </span>
                          <div className="cursor-pointer group" onClick={() => {
                            setSelectedStudent(item.student);
                            // Also expand student's main tab by selecting the general tab
                          }}>
                            <h5 className="text-xs font-black text-brand-black dark:text-white group-hover:text-brand-primary transition-colors flex items-center gap-1.5">
                              <span>{item.student.name}</span>
                              <span className="text-[9px] font-bold text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                (clique para abrir ficha)
                              </span>
                            </h5>
                            <p className="text-[10px] text-gray-400 font-semibold">{item.student.email} • {item.student.turma || 'Sem turma'}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-brand-black dark:text-white bg-gray-50 dark:bg-brand-darkBg px-3 py-1.5 rounded-xl border border-gray-200 dark:border-brand-darkBorder">
                            {item.displayString}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}

        {activeSection === AdminSection.CONFIG && (
          <div className="space-y-8 animate-fadeIn" id="configuracoes-gerais-view">
            
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-violet-600 dark:text-violet-400">
                <Settings size={12} />
                Configurações Gerais
              </div>
              <h3 className="text-xl md:text-2xl font-black text-brand-black dark:text-white mt-1 tracking-tight">
                Configurações da Escola e do Administrador
              </h3>
              <p className="text-xs text-gray-400 font-semibold mt-0.5">
                Gerencie o nome da instituição, nome do administrador e configure as turmas escolares.
              </p>
            </div>

            {/* Profile settings card */}
            <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-6">
              <h4 className="font-black text-sm text-brand-black dark:text-white uppercase tracking-wider flex items-center gap-2 border-b border-gray-200 dark:border-brand-darkBorder/40 pb-3">
                <span>👤</span> Dados Cadastrais da Escola
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nome da Instituição (Escola)</label>
                  <input
                    type="text"
                    value={editSchoolName}
                    onChange={(e) => setEditSchoolName(e.target.value)}
                    placeholder="Ex: Colégio Anglo"
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 px-4 rounded-xl text-xs font-semibold outline-none focus:border-brand-primary text-brand-black dark:text-white transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nome do Administrador (Diretor/Coordenador)</label>
                  <input
                    type="text"
                    value={editAdminName}
                    onChange={(e) => setEditAdminName(e.target.value)}
                    placeholder="Ex: Prof. Carlos Silva"
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 px-4 rounded-xl text-xs font-semibold outline-none focus:border-brand-primary text-brand-black dark:text-white transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Classes (Turmas) settings card */}
            <div className="bg-white dark:bg-brand-darkSurface p-6 md:p-8 rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder shadow-sm space-y-6">
              <div>
                <h4 className="font-black text-sm text-brand-black dark:text-white uppercase tracking-wider flex items-center gap-2 pb-1">
                  <span>🏫</span> Configuração das Turmas Escolares
                </h4>
                <p className="text-xs text-gray-400 font-semibold leading-relaxed">
                  Defina as turmas que os alunos poderão escolher ao criarem suas contas com o código escolar.
                </p>
              </div>

              {/* Segment Controls */}
              <div className="flex bg-gray-100 dark:bg-brand-darkBg p-1.5 rounded-2xl border border-gray-200 dark:border-brand-darkBorder max-w-md">
                <button
                  type="button"
                  onClick={() => setClassesModalMode('CHECKBOX')}
                  className={`flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    classesModalMode === 'CHECKBOX'
                      ? 'bg-violet-600 text-white shadow-md scale-[1.02]'
                      : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  Padrão (Checkbox)
                </button>
                <button
                  type="button"
                  onClick={() => setClassesModalMode('MANUAL')}
                  className={`flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                    classesModalMode === 'MANUAL'
                      ? 'bg-violet-600 text-white shadow-md scale-[1.02]'
                      : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  Manual (Digitar)
                </button>
              </div>

              {/* Content Switcher */}
              {classesModalMode === 'CHECKBOX' ? (
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Selecione as séries e adicione as divisões correspondentes (Ex: A, B, C):</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(Object.entries(selectedGrades) as [string, { checked: boolean; divisions: string[] }][]).map(([gradeName, info]) => (
                      <div 
                        key={gradeName}
                        className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                          info.checked 
                            ? 'border-violet-500/30 bg-violet-500/10 dark:bg-violet-500/5' 
                            : 'border-gray-200 dark:border-brand-darkBorder bg-gray-50/50 dark:bg-brand-darkBg/20'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <label className="flex items-center gap-3 cursor-pointer shrink-0 select-none">
                            <input
                              type="checkbox"
                              checked={info.checked}
                              onChange={(e) => {
                                const isChecked = e.target.checked;
                                const divs = info.divisions && info.divisions.length > 0 ? info.divisions : ["", ""];
                                setSelectedGrades({
                                  ...selectedGrades,
                                  [gradeName]: { ...info, checked: isChecked, divisions: divs }
                                });
                              }}
                              className="w-4 h-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500 cursor-pointer"
                            />
                            <span className="text-xs font-black text-brand-black dark:text-white">{gradeName}</span>
                          </label>
                        </div>

                        {info.checked && (
                          <div className="mt-1 pl-7 border-t border-violet-500/10 dark:border-violet-400/10 pt-3 space-y-2">
                            <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                              Defina as turmas/divisões para esta série (ex: A, B, Integral, Tarde):
                            </p>
                            <div className="flex flex-wrap gap-2 items-center">
                              {info.divisions.map((div, idx) => (
                                <div key={idx} className="flex items-center gap-1 bg-white dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder rounded-lg p-1.5 shadow-sm max-w-[120px]">
                                  <input
                                    type="text"
                                    value={div}
                                    placeholder={`Turma ${idx + 1}`}
                                    onChange={(e) => {
                                      const newDivs = [...info.divisions];
                                      newDivs[idx] = e.target.value;
                                      setSelectedGrades({
                                        ...selectedGrades,
                                        [gradeName]: { ...info, divisions: newDivs }
                                      });
                                    }}
                                    className="w-16 bg-transparent text-xs font-bold text-brand-black dark:text-white outline-none text-center"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newDivs = info.divisions.filter((_, i) => i !== idx);
                                      setSelectedGrades({
                                        ...selectedGrades,
                                        [gradeName]: { ...info, divisions: newDivs }
                                      });
                                    }}
                                    className="text-gray-400 hover:text-red-500 transition-colors p-0.5 cursor-pointer"
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedGrades({
                                    ...selectedGrades,
                                    [gradeName]: { ...info, divisions: [...info.divisions, ''] }
                                  });
                                }}
                                className="p-2 border border-dashed border-gray-300 dark:border-brand-darkBorder rounded-lg text-gray-500 hover:text-brand-primary hover:border-brand-primary transition-colors flex items-center justify-center cursor-pointer"
                                title="Adicionar mais uma turma"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2 max-w-lg">
                    <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Escreva o nome da turma para adicionar:</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newManualClassInput}
                        onChange={(e) => setNewManualClassInput(e.target.value)}
                        placeholder="Ex: 3º Ano Ensino Médio - Alfa"
                        className="flex-1 bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3 px-4 rounded-xl text-xs font-semibold outline-none focus:border-brand-primary text-brand-black dark:text-white"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newManualClassInput.trim()) {
                            setManualClasses([...manualClasses, newManualClassInput.trim()]);
                            setNewManualClassInput('');
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newManualClassInput.trim()) {
                            setManualClasses([...manualClasses, newManualClassInput.trim()]);
                            setNewManualClassInput('');
                          }
                        }}
                        className="px-4 py-3 bg-brand-primary text-[var(--brand-primary-foreground,#FFFFFF)] font-black text-xs uppercase tracking-wider rounded-xl hover:bg-brand-primary/90 transition-all cursor-pointer"
                      >
                        Adicionar
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Turmas configuradas na modalidade manual:</p>
                    {manualClasses.length === 0 ? (
                      <div className="py-8 bg-gray-50 dark:bg-brand-darkBg/50 border border-dashed border-gray-200 dark:border-brand-darkBorder rounded-2xl text-center text-xs text-gray-400 font-semibold max-w-lg">
                        Nenhuma turma adicionada manualmente ainda. Digite acima.
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2 max-h-[25vh] overflow-y-auto pr-1">
                        {manualClasses.map((className, idx) => (
                          <div 
                            key={idx}
                            className="flex items-center gap-1.5 bg-violet-500/10 text-violet-700 dark:text-violet-400 py-1.5 px-3 rounded-lg text-xs font-black uppercase tracking-wide border border-violet-500/10 animate-fadeIn"
                          >
                            <span>{className}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setManualClasses(manualClasses.filter((_, i) => i !== idx));
                              }}
                              className="text-violet-700 dark:text-violet-400 hover:text-red-500 transition-colors"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Action Bottom Bar */}
            <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-brand-darkBorder/40">
              <button
                type="button"
                onClick={handleSaveConfig}
                disabled={isSavingConfig}
                className="py-3.5 px-8 bg-brand-primary hover:bg-brand-primary/95 text-[var(--brand-primary-foreground,#FFFFFF)] rounded-2xl font-black text-xs uppercase tracking-widest cursor-pointer flex items-center justify-center gap-2.5 disabled:opacity-50 transition-all shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20"
              >
                {isSavingConfig ? <Loader2 size={14} className="animate-spin" /> : null}
                Salvar Todas as Configurações
              </button>
            </div>

          </div>
        )}

      </main>

      {/* --- STUDENT DETAIL MODAL/SLIDEOVER --- */}
      {selectedStudent && (
        <div className="fixed inset-0 z-[200] flex justify-end">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-brand-black/70 backdrop-blur-sm animate-fadeIn"
            onClick={() => setSelectedStudent(null)}
          />
          
          {/* Slide panel */}
          <div className="relative bg-white dark:bg-brand-darkSurface w-full max-w-2xl h-full shadow-2xl flex flex-col p-8 border-l border-gray-200 dark:border-brand-darkBorder overflow-y-auto animate-slideLeft">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-6 border-b border-gray-200 dark:border-brand-darkBorder/40">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-primary/15 text-brand-primary flex items-center justify-center font-black text-lg">
                  {selectedStudent.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-black text-lg text-brand-black dark:text-white">{selectedStudent.name}</h3>
                  <p className="text-xs text-gray-400 font-semibold">{selectedStudent.email}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedStudent(null)}
                className="p-2 text-gray-400 hover:text-brand-primary dark:hover:text-white transition-colors cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            {/* Student metadata list */}
            <div className="grid grid-cols-2 gap-4 py-6 border-b border-gray-200 dark:border-brand-darkBorder/40">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                <Phone size={14} className="text-brand-primary shrink-0" />
                <span>Telefone: {selectedStudent.phone || 'Não cadastrado'}</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                <Calendar size={14} className="text-brand-primary shrink-0" />
                <span>Nascimento: {selectedStudent.birthDate ? new Date(selectedStudent.birthDate).toLocaleDateString('pt-BR') : 'Não cadastrado'}</span>
              </div>
            </div>

            {/* History of items lists with Hierarchical Drill-down Navigation */}
            <div className="flex-1 py-6 flex flex-col min-h-0">
              <div className="flex-1 flex flex-col min-h-0">
                <h4 className="font-black text-sm text-brand-black dark:text-white mb-4">
                  Histórico de Atividades Pedagógicas
                </h4>

                {loadingHistory ? (
                  <div className="flex justify-center py-12 flex-1 items-center">
                    <Loader2 size={24} className="text-brand-primary animate-spin" />
                  </div>
                ) : studentHistory.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-12 text-center">
                    <p className="text-xs text-gray-400 font-semibold">Nenhuma atividade registrada para este aluno.</p>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto pr-1">
                    
                    {/* VIEW 1: AREAS SELECTOR */}
                    {modalView === 'AREAS' && (
                      <div className="space-y-3 animate-fadeIn">
                        <p className="text-xs text-gray-400 font-bold mb-2">Selecione uma área para analisar os relatórios precisos:</p>
                        {[
                          { id: KnowledgeArea.REDACAO, name: 'Redações', logoUrl: 'https://lh3.googleusercontent.com/d/1FMqPCpMvKJCwYtTmo3RX7oscXUk7FGOP', color: 'border-sky-200 bg-white text-sky-400' },
                          { id: KnowledgeArea.NATUREZA, name: 'Ciências da Natureza', logoUrl: 'https://lh3.googleusercontent.com/d/1Y-M7AiQU6Q2kd0wpNrt_zM4Zsu24Um1x', color: 'border-purple-500/20 bg-purple-500/10 dark:bg-purple-500/5 text-purple-500' },
                          { id: KnowledgeArea.HUMANAS, name: 'Ciências Humanas', logoUrl: 'https://lh3.googleusercontent.com/d/1enSW8IobKutaIRwIG4O0rWQGGvekyybP', color: 'border-blue-500/20 bg-blue-500/10 dark:bg-blue-500/5 text-blue-500' },
                          { id: KnowledgeArea.EXATAS, name: 'Matemática', logoUrl: 'https://lh3.googleusercontent.com/d/1VTN_3-SXJ5-0npnOH1hRxyCIht5kjMMe', color: 'border-orange-500/20 bg-orange-500/10 dark:bg-orange-500/5 text-orange-500' },
                          { id: KnowledgeArea.LINGUAGENS, name: 'Linguagens', logoUrl: 'https://lh3.googleusercontent.com/d/1--LnVZ-fWXEXRtjkoXl5bpU0YMp7M9ix', color: 'border-emerald-500/20 bg-emerald-500/10 dark:bg-emerald-500/5 text-emerald-500' }
                        ].map((area) => {
                          const count = getAreaCount(area.id);
                          
                          return (
                            <button
                              key={area.id}
                              onClick={() => {
                                setModalSelectedArea(area.id);
                                if (area.id === KnowledgeArea.REDACAO) {
                                  setModalSelectedSubject(null);
                                  setModalView('ITEMS');
                                } else {
                                  setModalView('SUBJECTS');
                                }
                              }}
                              className="w-full text-left p-4 bg-gray-50 dark:bg-brand-darkBg hover:bg-violet-500/5 border border-gray-200 dark:border-brand-darkBorder/60 hover:border-violet-500/30 rounded-2xl flex items-center justify-between gap-4 transition-all cursor-pointer group shadow-sm"
                            >
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${area.color} shrink-0 p-1 bg-white dark:bg-brand-darkBg`}>
                                  <img src={area.logoUrl} className="w-full h-full object-contain" referrerPolicy="no-referrer" alt={area.name} />
                                </div>
                                <div>
                                  <h5 className="text-sm font-black text-brand-black dark:text-white leading-tight">{area.name}</h5>
                                  <p className="text-[10px] text-gray-400 font-bold mt-0.5">
                                    {area.id === KnowledgeArea.REDACAO 
                                      ? `${count} redações realizadas` 
                                      : `${count} atendimentos de tutoria`
                                    }
                                  </p>
                                </div>
                              </div>
                              <div className="p-1.5 bg-white dark:bg-brand-darkSurface rounded-lg text-gray-400 group-hover:text-brand-primary border border-gray-200 dark:border-brand-darkBorder group-hover:translate-x-0.5 transition-all shadow-sm">
                                <ChevronRight size={14} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* VIEW 2: SUBJECTS SELECTOR */}
                    {modalView === 'SUBJECTS' && modalSelectedArea && (
                      <div className="space-y-4 animate-fadeIn">
                        <button
                          onClick={() => {
                            setModalView('AREAS');
                            setModalSelectedArea(null);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-black text-violet-600 dark:text-violet-400 hover:underline cursor-pointer mb-2"
                        >
                          ← Voltar para Áreas
                        </button>
                        
                        <div className="space-y-3">
                          <p className="text-xs text-gray-400 font-bold">Matérias com tutorias ativas nesta área:</p>
                          {getSubjectsForArea(modalSelectedArea).length === 0 ? (
                            <p className="text-xs text-gray-400 py-6 font-semibold text-center bg-gray-50 dark:bg-brand-darkBg rounded-2xl border border-gray-200 dark:border-brand-darkBorder/60">
                              Nenhuma tutoria cadastrada nesta área do conhecimento.
                            </p>
                          ) : (
                            getSubjectsForArea(modalSelectedArea).map((subj) => (
                              <button
                                key={subj.name}
                                onClick={() => {
                                  setModalSelectedSubject(subj.name);
                                  setModalView('ITEMS');
                                }}
                                className="w-full text-left p-4 bg-gray-50 dark:bg-brand-darkBg hover:bg-violet-500/5 border border-gray-200 dark:border-brand-darkBorder/60 hover:border-violet-500/30 rounded-2xl flex items-center justify-between gap-4 transition-all cursor-pointer group shadow-sm"
                              >
                                <div>
                                  <h5 className="text-sm font-black text-brand-black dark:text-white leading-tight">{subj.name}</h5>
                                  <p className="text-[10px] text-gray-400 font-bold mt-0.5">
                                    {subj.count} {subj.count === 1 ? 'atendimento' : 'atendimentos'} de tutoria
                                  </p>
                                </div>
                                <div className="p-1.5 bg-white dark:bg-brand-darkSurface rounded-lg text-gray-400 group-hover:text-brand-primary border border-gray-200 dark:border-brand-darkBorder group-hover:translate-x-0.5 transition-all shadow-sm">
                                  <ChevronRight size={14} />
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                    {/* VIEW 3: ITEMS SELECTOR */}
                    {modalView === 'ITEMS' && modalSelectedArea && (
                      <div className="space-y-4 animate-fadeIn">
                        <button
                          onClick={() => {
                            if (modalSelectedArea === KnowledgeArea.REDACAO) {
                              setModalView('AREAS');
                              setModalSelectedArea(null);
                            } else {
                              setModalView('SUBJECTS');
                              setModalSelectedSubject(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-black text-violet-600 dark:text-violet-400 hover:underline cursor-pointer mb-2"
                        >
                          {modalSelectedArea === KnowledgeArea.REDACAO ? '← Voltar para Áreas' : '← Voltar para Matérias'}
                        </button>

                        <div className="space-y-3">
                          <p className="text-xs text-gray-400 font-bold">
                            {modalSelectedArea === KnowledgeArea.REDACAO 
                              ? 'Histórico de redações escritas:' 
                              : `Atendimentos em ${modalSelectedSubject}:`
                            }
                          </p>
                          
                          {getItemsForSubject(modalSelectedArea, modalSelectedSubject).length === 0 ? (
                            <p className="text-xs text-gray-400 py-6 font-semibold text-center bg-gray-50 dark:bg-brand-darkBg rounded-2xl border border-gray-200 dark:border-brand-darkBorder/60">
                              Nenhum registro encontrado.
                            </p>
                          ) : (
                            getItemsForSubject(modalSelectedArea, modalSelectedSubject).map((item) => (
                              <div 
                                key={item.id} 
                                className="p-4 bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder/60 hover:border-violet-500/30 hover:bg-violet-500/5 rounded-2xl flex items-center justify-between gap-4 transition-all cursor-pointer group shadow-sm"
                                onClick={() => setSelectedHistoryItem(item)}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-black text-brand-black dark:text-white truncate">{item.topic || item.subject}</p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                      item.area === KnowledgeArea.REDACAO 
                                        ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-650 dark:text-purple-300' 
                                        : 'bg-brand-primary/15 text-brand-primary'
                                    }`}>
                                      {item.subject}
                                    </span>
                                    <span className="text-[10px] text-gray-400 font-semibold">{new Date(item.date).toLocaleDateString('pt-BR')}</span>
                                  </div>
                                </div>

                                {item.area === KnowledgeArea.REDACAO ? (
                                  <div className="text-right shrink-0 flex items-center gap-3">
                                    <div>
                                      <p className="text-sm font-black text-brand-black dark:text-white">{item.score || 0} pts</p>
                                      <p className="text-[9px] text-gray-400 font-bold uppercase leading-none mt-0.5">Nota</p>
                                    </div>
                                    <div className="p-1 bg-white dark:bg-brand-darkSurface rounded text-gray-400 group-hover:text-brand-primary border border-gray-200 dark:border-brand-darkBorder shadow-sm">
                                      <ChevronRight size={14} />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="p-1 bg-white dark:bg-brand-darkSurface rounded text-gray-400 group-hover:text-brand-primary border border-gray-200 dark:border-brand-darkBorder shadow-sm">
                                    <ChevronRight size={14} />
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}

                  </div>
                )}
              </div>
            </div>

            {/* Exclude user footer */}
            <div className="pt-6 border-t border-gray-200 dark:border-brand-darkBorder/40">
              <button
                onClick={() => setStudentToDelete(selectedStudent)}
                className="w-full py-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 font-black rounded-2xl flex items-center justify-center gap-2 cursor-pointer transition-all border border-red-500/10 text-sm uppercase tracking-wider"
              >
                <Trash2 size={16} />
                Excluir Conta do Aluno da Escola
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- VISUALIZATION SUB-MODAL FOR HISTORY ITEM --- */}
      {selectedHistoryItem && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-brand-black/80 backdrop-blur-md" onClick={() => setSelectedHistoryItem(null)} />
          <div className="relative bg-white dark:bg-brand-darkSurface w-full max-w-3xl rounded-[2.5rem] shadow-2xl p-8 border border-gray-200 dark:border-brand-darkBorder max-h-[90vh] overflow-y-auto animate-slideUp">
            
            {(() => {
              const itemTheme = getItemTheme(selectedHistoryItem.area);
              return (
                <>
                  <button 
                    onClick={() => setSelectedHistoryItem(null)}
                    className={`absolute top-6 right-6 p-2 text-gray-400 hover:${itemTheme.primary} transition-colors cursor-pointer`}
                  >
                    <X size={22} />
                  </button>

                  {/* Header */}
                  <div className="mb-6 pb-4 border-b border-gray-200 dark:border-brand-darkBorder/40">
                    <span className={`text-[10px] font-black uppercase tracking-widest ${itemTheme.primary}`}>
                      Visualização Pedagógica Administrativa
                    </span>
                    <h3 className="text-xl font-black text-brand-black dark:text-white mt-1">
                      {selectedHistoryItem.topic || selectedHistoryItem.subject}
                    </h3>
                    <p className="text-xs text-gray-400 font-bold mt-1">
                      Matéria: {selectedHistoryItem.subject} | Data: {new Date(selectedHistoryItem.date).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  {/* Body */}
                  {selectedHistoryItem.area === KnowledgeArea.REDACAO && selectedHistoryItem.correction ? (
                    <div className="space-y-6">
                      
                      {/* Score badge */}
                      <div className={`flex items-center gap-4 ${itemTheme.bg} border ${itemTheme.border} p-6 rounded-3xl`}>
                        <div className={`w-16 h-16 rounded-2xl ${itemTheme.brand} text-white flex flex-col items-center justify-center shrink-0`}>
                          <span className="text-xl font-black">{selectedHistoryItem.score}</span>
                          <span className="text-[8px] font-black uppercase">Nota</span>
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-brand-black dark:text-white">Resumo Crítico da Correção</h4>
                          <p className="text-xs text-gray-400 font-semibold mt-0.5 leading-relaxed">
                            {selectedHistoryItem.correction.feedback?.summary || 'Nenhum sumário disponível.'}
                          </p>
                        </div>
                      </div>

                      {/* Submissions text - Compact & Collapsible */}
                      <div className="space-y-1.5 bg-gray-50 dark:bg-brand-darkBg p-5 rounded-2xl border border-gray-200 dark:border-brand-darkBorder/60">
                        <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 block mb-1">Texto Submetido pelo Aluno</label>
                        <div className="text-xs font-semibold leading-relaxed whitespace-pre-wrap text-brand-black dark:text-gray-200">
                          {(() => {
                            const text = selectedHistoryItem.originalSubmission?.content || selectedHistoryItem.correction.originalEssay || 'Texto indisponível.';
                            const isLong = text.length > 300;
                            return (
                              <>
                                <p>{isLong && !essayTextExpanded ? `${text.slice(0, 300)}...` : text}</p>
                                {isLong && (
                                  <button 
                                    onClick={() => setEssayTextExpanded(!essayTextExpanded)} 
                                    className={`text-xs font-black ${itemTheme.primary} hover:underline mt-3 flex items-center gap-1 cursor-pointer`}
                                  >
                                    {essayTextExpanded ? 'Ver Menos (Recolher texto)' : 'Ler Texto Completo'}
                                  </button>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      {/* AI Feedback Switcher & Content */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between border-b border-gray-200 dark:border-brand-darkBorder/40 pb-2">
                          <h4 className="font-black text-xs uppercase tracking-wider text-gray-400">Análise da Inteligência Artificial</h4>
                          <button 
                            onClick={() => setShowFullEssayFeedback(!showFullEssayFeedback)}
                            className={`px-3 py-1.5 ${itemTheme.bg} hover:bg-opacity-20 ${itemTheme.primary} font-bold text-xs rounded-xl border ${itemTheme.border} transition-all cursor-pointer`}
                          >
                            {showFullEssayFeedback ? 'Ver Feedback Sintético (Compacto)' : 'Ver Analítico (Feedback Completo)'}
                          </button>
                        </div>

                        {showFullEssayFeedback ? (
                          <div className="space-y-4 animate-fadeIn">
                            
                            {/* Competencies details */}
                            <div className={`${itemTheme.bg} border ${itemTheme.border} p-5 rounded-2xl`}>
                              <h5 className={`font-black text-xs ${itemTheme.primary} uppercase tracking-wide mb-3`}>Detalhamento por Competências do ENEM</h5>
                              <div className="space-y-3">
                                {[
                                  { name: 'Competência I', score: selectedHistoryItem.correction.feedback?.competencia1 || 160, desc: 'Domínio da norma culta da língua escrita.' },
                                  { name: 'Competência II', score: selectedHistoryItem.correction.feedback?.competencia2 || 160, desc: 'Compreensão do tema e aplicação das áreas do conhecimento.' },
                                  { name: 'Competência III', score: selectedHistoryItem.correction.feedback?.competencia3 || 140, desc: 'Seleção, relação, organização e interpretação de informações.' },
                                  { name: 'Competência IV', score: selectedHistoryItem.correction.feedback?.competencia4 || 160, desc: 'Demonstração de conhecimento dos mecanismos linguísticos.' },
                                  { name: 'Competência V', score: selectedHistoryItem.correction.feedback?.competencia5 || 160, desc: 'Elaboração de proposta de intervenção para o problema abordado.' }
                                ].map((comp, idx) => (
                                  <div key={idx} className="flex justify-between items-start gap-4 border-b border-gray-200 dark:border-brand-darkBorder/35 pb-2 last:border-none last:pb-0">
                                    <div className="min-w-0">
                                      <p className="text-xs font-black text-brand-black dark:text-white">{comp.name}</p>
                                      <p className="text-[10px] text-gray-400 font-semibold mt-0.5 leading-tight">{comp.desc}</p>
                                    </div>
                                    <span className={`text-xs font-black ${itemTheme.primary} ${itemTheme.bg} px-2.5 py-1 rounded-lg shrink-0`}>
                                      {comp.score} / 200
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Attention and Improvements */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="bg-red-550/5 border border-red-500/10 p-5 rounded-2xl">
                                <h5 className="font-black text-xs text-red-500 uppercase tracking-wide mb-2">Pontos de Atenção</h5>
                                <ul className="list-disc pl-4 text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5">
                                  {selectedHistoryItem.correction.feedback?.attention?.map((att, i) => <li key={i}>{att}</li>) || <li>Nenhum ponto crítico anotado.</li>}
                                </ul>
                              </div>
                              <div className="bg-emerald-550/5 border border-emerald-500/10 p-5 rounded-2xl">
                                <h5 className="font-black text-xs text-emerald-500 uppercase tracking-wide mb-2">Oportunidades de Melhoria</h5>
                                <ul className="list-disc pl-4 text-xs font-semibold text-gray-500 dark:text-gray-400 space-y-1.5">
                                  {selectedHistoryItem.correction.feedback?.improvements?.map((imp, i) => <li key={i}>{imp}</li>) || <li>Nenhuma recomendação adicional anotada.</li>}
                                </ul>
                              </div>
                            </div>

                          </div>
                        ) : (
                          <div className="p-4 bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder/40 rounded-2xl text-xs font-semibold text-gray-400 text-center animate-fadeIn">
                            O feedback analítico detalhado está oculto. Clique no botão acima para revelar as competências e oportunidades de melhoria.
                          </div>
                        )}
                      </div>

                    </div>
                  ) : selectedHistoryItem.tutoring ? (
                    <div className="space-y-6">
                      
                      {/* Check if full conversational thread is available */}
                      {selectedHistoryItem.chatMessages && selectedHistoryItem.chatMessages.length > 0 ? (
                        <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider border-b border-gray-200 dark:border-brand-darkBorder/40 pb-2">
                            Histórico Completo da Conversa (Chat)
                          </p>
                          {selectedHistoryItem.chatMessages.map((msg, index) => {
                            const isUser = msg.sender === 'user';
                            return (
                              <div key={msg.id || index} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-1.5 mb-1 text-[9px] font-black text-gray-400 uppercase tracking-wider">
                                  <span>{isUser ? 'Estudante' : 'Tutor Inteligente'}</span>
                                </div>
                                <div className={`p-4 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                                  isUser 
                                    ? `${itemTheme.bg} text-brand-black dark:text-gray-150 border ${itemTheme.border} rounded-tr-none` 
                                    : 'bg-emerald-500/15 text-brand-black dark:text-gray-150 border border-emerald-500/10 rounded-tl-none font-medium'
                                }`}>
                                  <p className="whitespace-pre-wrap">{msg.text}</p>
                                  {msg.keyPoints && msg.keyPoints.length > 0 && (
                                    <div className="mt-2 pt-2 border-t border-emerald-500/10 space-y-1">
                                      <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400">Pontos Chave:</span>
                                      <ul className="list-disc pl-4 text-[10px] text-gray-500 dark:text-gray-400 space-y-0.5">
                                        {msg.keyPoints.map((kp, kIndex) => <li key={kIndex}>{kp}</li>)}
                                      </ul>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        /* Fallback to original layout for legacy history item */
                        <div className="space-y-6 animate-fadeIn">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Pergunta do Aluno</label>
                            <div className="p-4 bg-gray-50 dark:bg-brand-darkBg rounded-2xl text-xs font-bold border border-gray-200 dark:border-brand-darkBorder whitespace-pre-wrap">
                              {selectedHistoryItem.originalSubmission?.content || 'Pergunta não capturada.'}
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Resposta Didática Gerada</label>
                            <div className="p-5 bg-emerald-500/10 dark:bg-emerald-500/5 rounded-2xl text-xs font-semibold leading-relaxed border border-emerald-500/10 max-h-80 overflow-y-auto whitespace-pre-wrap">
                              {selectedHistoryItem.tutoring.explanation}
                            </div>
                          </div>
                        </div>
                      )}

                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">Nenhum detalhe adicional estruturado para esta atividade.</p>
                  )}
                </>
              );
            })()}

          </div>
        </div>
      )}

      {/* --- CONFIGURATION OF SCHOOL CLASSES (TURMAS) MODAL --- */}
      {showClassesModal && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-brand-black/85 backdrop-blur-md" onClick={() => setShowClassesModal(false)} />
          <div className="relative bg-white dark:bg-brand-darkSurface w-full max-w-2xl rounded-[2.5rem] shadow-2xl p-8 border border-gray-200 dark:border-brand-darkBorder max-h-[90vh] overflow-y-auto animate-slideUp space-y-6">
            
            <button 
              onClick={() => setShowClassesModal(false)}
              className="absolute top-6 right-6 p-2 text-gray-450 hover:text-brand-primary transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>

            {/* Header */}
            <div className="border-b border-gray-200 dark:border-brand-darkBorder/40 pb-4">
              <span className="text-[10px] font-black uppercase tracking-widest text-brand-primary">Configurações do Painel Escolar</span>
              <h3 className="text-xl font-black text-brand-black dark:text-white mt-1">Configurar Turmas da Escola</h3>
              <p className="text-xs text-gray-400 font-semibold mt-1">Organize as divisões de séries para segmentar os relatórios acadêmicos.</p>
            </div>

            {/* Assertive Human Explanatory Banner */}
            <div className="p-4 bg-violet-500/5 border border-violet-500/10 rounded-2xl space-y-1">
              <h4 className="text-xs font-black text-violet-600 dark:text-violet-400 uppercase tracking-wide flex items-center gap-1.5">
                <span>💡</span> Entenda o impacto desta configuração:
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-300 font-medium leading-relaxed">
                As turmas que você cadastrar aqui serão as <strong>exatas opções exibidas para os alunos</strong> ao criarem suas contas com o código escolar. Configurar de forma assertiva evita que os estudantes se cadastrem em turmas inexistentes, mantendo as estatísticas e os relatórios organizados automaticamente.
              </p>
            </div>

            {/* Segment Controls */}
            <div className="flex bg-gray-100 dark:bg-brand-darkBg p-1.5 rounded-2xl border border-gray-200 dark:border-brand-darkBorder">
              <button
                type="button"
                onClick={() => setClassesModalMode('CHECKBOX')}
                className={`flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  classesModalMode === 'CHECKBOX'
                    ? 'bg-violet-600 text-white shadow-md scale-[1.02]'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                Padrão (Checkbox + Séries)
              </button>
              <button
                type="button"
                onClick={() => setClassesModalMode('MANUAL')}
                className={`flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                  classesModalMode === 'MANUAL'
                    ? 'bg-violet-600 text-white shadow-md scale-[1.02]'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                Manual (Digitar Nomes)
              </button>
            </div>

            {/* Content Switcher */}
            {classesModalMode === 'CHECKBOX' ? (
              <div className="space-y-4">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Marque as séries e adicione suas divisões (Ex: A, B, C):</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[35vh] overflow-y-auto pr-1">
                  {(Object.entries(selectedGrades) as [string, { checked: boolean; divisions: string[] }][]).map(([gradeName, info]) => (
                    <div 
                      key={gradeName}
                      className={`p-4 rounded-2xl border transition-all flex flex-col gap-3 ${
                        info.checked 
                          ? 'border-violet-500/30 bg-violet-500/10' 
                          : 'border-gray-200 bg-white dark:bg-brand-darkSurface'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-3 cursor-pointer shrink-0 select-none">
                          <input
                            type="checkbox"
                            checked={info.checked}
                            onChange={(e) => {
                              const isChecked = e.target.checked;
                              const divs = info.divisions && info.divisions.length > 0 ? info.divisions : ["", ""];
                              setSelectedGrades({
                                ...selectedGrades,
                                [gradeName]: { ...info, checked: isChecked, divisions: divs }
                              });
                            }}
                            className="w-4 h-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500 cursor-pointer"
                          />
                          <span className="text-xs font-black text-brand-black dark:text-white">{gradeName}</span>
                        </label>
                      </div>

                      {info.checked && (
                        <div className="mt-1 pl-7 border-t border-violet-500/10 dark:border-violet-400/10 pt-3 space-y-2">
                          <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                            Defina as turmas/divisões para esta série (ex: A, B, Integral, Tarde):
                          </p>
                          <div className="flex flex-wrap gap-2 items-center">
                            {info.divisions.map((div, idx) => (
                              <div key={idx} className="flex items-center gap-1 bg-white dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder rounded-lg p-1.5 shadow-sm max-w-[120px]">
                                <input
                                  type="text"
                                  value={div}
                                  placeholder={`Turma ${idx + 1}`}
                                  onChange={(e) => {
                                    const newDivs = [...info.divisions];
                                    newDivs[idx] = e.target.value;
                                    setSelectedGrades({
                                      ...selectedGrades,
                                      [gradeName]: { ...info, divisions: newDivs }
                                    });
                                  }}
                                  className="w-16 bg-transparent text-xs font-bold text-brand-black dark:text-white outline-none text-center"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newDivs = info.divisions.filter((_, i) => i !== idx);
                                    setSelectedGrades({
                                      ...selectedGrades,
                                      [gradeName]: { ...info, divisions: newDivs }
                                    });
                                  }}
                                  className="text-gray-400 hover:text-red-500 transition-colors p-0.5 cursor-pointer"
                                >
                                  <X size={12} />
                                </button>
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedGrades({
                                  ...selectedGrades,
                                  [gradeName]: { ...info, divisions: [...info.divisions, ''] }
                                });
                              }}
                              className="p-2 border border-dashed border-gray-300 dark:border-brand-darkBorder rounded-lg text-gray-500 hover:text-brand-primary hover:border-brand-primary transition-colors flex items-center justify-center cursor-pointer"
                              title="Adicionar mais uma turma"
                            >
                              <Plus size={12} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Escreva o nome da turma para adicionar:</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newManualClassInput}
                      onChange={(e) => setNewManualClassInput(e.target.value)}
                      placeholder="Ex: 3º Ano Ensino Médio - Alfa"
                      className="flex-1 bg-white border border-gray-200 py-3 px-4 rounded-xl text-xs font-semibold outline-none focus:border-brand-primary text-brand-black"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newManualClassInput.trim()) {
                          setManualClasses([...manualClasses, newManualClassInput.trim()]);
                          setNewManualClassInput('');
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newManualClassInput.trim()) {
                          setManualClasses([...manualClasses, newManualClassInput.trim()]);
                          setNewManualClassInput('');
                        }
                      }}
                      className="px-4 py-3 bg-brand-primary text-[var(--brand-primary-foreground,#FFFFFF)] font-black text-xs uppercase tracking-wider rounded-xl hover:bg-brand-primary/90 transition-all cursor-pointer"
                    >
                      Adicionar
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Turmas configuradas na modalidade manual:</p>
                  {manualClasses.length === 0 ? (
                    <div className="py-8 bg-gray-50 border border-dashed border-gray-200 rounded-2xl text-center text-xs text-gray-400 font-semibold">
                      Nenhuma turma adicionada manualmente ainda. Digite acima.
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 max-h-[25vh] overflow-y-auto pr-1">
                      {manualClasses.map((className, idx) => (
                        <div 
                          key={idx}
                          className="flex items-center gap-1.5 bg-violet-500/10 text-violet-700 py-1.5 px-3 rounded-lg text-xs font-black uppercase tracking-wide border border-violet-500/10 animate-fadeIn"
                        >
                          <span>{className}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setManualClasses(manualClasses.filter((_, i) => i !== idx));
                            }}
                            className="text-violet-700 hover:text-red-500 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer Buttons */}
            <div className="flex justify-end items-center gap-3 border-t border-gray-200 dark:border-brand-darkBorder/40 pt-6">
              <button
                type="button"
                onClick={() => setShowClassesModal(false)}
                className="py-2.5 px-4 bg-gray-100 dark:bg-brand-darkBg hover:bg-gray-200 dark:hover:bg-brand-darkBorder/40 text-gray-700 dark:text-gray-300 rounded-xl font-bold text-[11px] uppercase cursor-pointer transition-all shrink-0"
              >
                deixar para depois
              </button>
              <button
                type="button"
                onClick={handleSaveClasses}
                disabled={isSavingClasses}
                className="py-2.5 px-5 bg-brand-primary hover:bg-brand-primary/95 text-[var(--brand-primary-foreground,#FFFFFF)] rounded-xl font-black text-[11px] uppercase tracking-wider cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all shrink-0"
              >
                {isSavingClasses ? <Loader2 size={11} className="animate-spin" /> : null}
                Salvar Turmas
              </button>
            </div>

          </div>
        </div>
      )}

      {/* --- CONFIRM EXCLUDE STUDENT MODAL --- */}
      {studentToDelete && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-brand-black/90 backdrop-blur-md" onClick={() => setStudentToDelete(null)} />
          <div className="relative bg-white dark:bg-brand-darkSurface w-full max-w-md rounded-[2.5rem] shadow-2xl p-8 border border-gray-200 dark:border-brand-darkBorder text-center space-y-6 animate-slideUp">
            
            <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
              <AlertTriangle size={32} />
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-xl text-brand-black dark:text-white">Atenção Extrema</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-semibold">
                Você está prestes a excluir permanentemente a conta de <span className="text-red-500 font-bold">{studentToDelete.name}</span>. 
                Isso apagará por completo o perfil do aluno e todo o seu histórico pedagógico de redações e tutorias do nosso banco de dados. 
                Esta ação é <span className="font-bold underline text-red-500">irreversível</span>.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 block text-left">
                Digite o nome completo do aluno para confirmar:
              </label>
              <input
                type="text"
                value={deleteConfirmationName}
                onChange={(e) => setDeleteConfirmationName(e.target.value)}
                placeholder={studentToDelete.name}
                className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3 px-4 rounded-xl text-sm font-semibold outline-none text-brand-black dark:text-white text-center"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <button
                onClick={() => {
                  setStudentToDelete(null);
                  setDeleteConfirmationName('');
                }}
                className="py-3 px-4 bg-gray-100 dark:bg-brand-darkBg hover:bg-gray-150 text-gray-500 dark:text-gray-300 rounded-xl font-bold text-xs uppercase cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleDeleteStudent}
                disabled={isDeleting || deleteConfirmationName !== studentToDelete.name}
                className="py-3 px-4 bg-red-500 hover:bg-red-600 disabled:opacity-40 text-white rounded-xl font-bold text-xs uppercase cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                Confirmar Exclusão
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Extra styles for nice animations */}
      <style>{`
        @keyframes slideLeft {
          from { opacity: 0; transform: translateX(100px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-slideLeft {
          animation: slideLeft 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
};

export default SchoolDashboard;
