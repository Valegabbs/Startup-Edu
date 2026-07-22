import React, { useState } from 'react';
import { 
  LogIn, 
  Mail, 
  Lock, 
  User, 
  Calendar, 
  Phone, 
  MapPin, 
  School, 
  Sparkles, 
  AlertCircle, 
  Loader2, 
  ArrowLeft,
  GraduationCap
} from 'lucide-react';
import { 
  auth, 
  saveFirebaseUserProfile, 
  fetchFirebaseUserProfile,
  generateSchoolCode,
  getSchoolInfoAndClasses
} from '../services/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { Tab, KnowledgeArea, UserProfile } from '../types';
import studentImg from '../src/assets/images/estudante_vector_1784144556903.jpg';
import educatorImg from '../src/assets/images/educador_vector_1784144569298.jpg';

const formatPhone = (value: string) => {
  const digits = value.replace(/\D/g, '');
  const truncated = digits.substring(0, 11);
  if (truncated.length === 0) return '';
  if (truncated.length <= 2) return `(${truncated}`;
  if (truncated.length <= 6) return `(${truncated.substring(0, 2)}) ${truncated.substring(2)}`;
  if (truncated.length <= 10) return `(${truncated.substring(0, 2)}) ${truncated.substring(2, 6)}-${truncated.substring(6)}`;
  return `(${truncated.substring(0, 2)}) ${truncated.substring(2, 7)}-${truncated.substring(7)}`;
};

const formatCEP = (value: string) => {
  const digits = value.replace(/\D/g, '');
  const truncated = digits.substring(0, 8);
  if (truncated.length === 0) return '';
  if (truncated.length <= 5) return truncated;
  return `${truncated.substring(0, 5)}-${truncated.substring(5)}`;
};

const BRAZIL_STATES = [
  { uf: 'AC', name: 'Acre' },
  { uf: 'AL', name: 'Alagoas' },
  { uf: 'AP', name: 'Amapá' },
  { uf: 'AM', name: 'Amazonas' },
  { uf: 'BA', name: 'Bahia' },
  { uf: 'CE', name: 'Ceará' },
  { uf: 'DF', name: 'Distrito Federal' },
  { uf: 'ES', name: 'Espírito Santo' },
  { uf: 'GO', name: 'Goiás' },
  { uf: 'MA', name: 'Maranhão' },
  { uf: 'MT', name: 'Mato Grosso' },
  { uf: 'MS', name: 'Mato Grosso do Sul' },
  { uf: 'MG', name: 'Minas Gerais' },
  { uf: 'PA', name: 'Pará' },
  { uf: 'PB', name: 'Paraíba' },
  { uf: 'PR', name: 'Paraná' },
  { uf: 'PE', name: 'Pernambuco' },
  { uf: 'PI', name: 'Piauí' },
  { uf: 'RJ', name: 'Rio de Janeiro' },
  { uf: 'RN', name: 'Rio Grande do Norte' },
  { uf: 'RS', name: 'Rio Grande do Sul' },
  { uf: 'RO', name: 'Rondônia' },
  { uf: 'RR', name: 'Roraima' },
  { uf: 'SC', name: 'Santa Catarina' },
  { uf: 'SP', name: 'São Paulo' },
  { uf: 'SE', name: 'Sergipe' },
  { uf: 'TO', name: 'Tocantins' }
];


interface PortalGatewayProps {
  onNavigate: (tab: Tab) => void;
  onAuthSuccess: (profile: UserProfile, firebaseUid: string, userType: 'aluno' | 'escola', schoolCode?: string) => void;
  isDarkMode: boolean;
}

enum GateType {
  ALUNO = 'ALUNO',
  ESCOLA = 'ESCOLA'
}

enum PortalMode {
  LOGIN = 'LOGIN',
  SIGNUP = 'SIGNUP'
}

const PortalGateway: React.FC<PortalGatewayProps> = ({ onNavigate, onAuthSuccess, isDarkMode }) => {
  const [gateType, setGateType] = useState<GateType>(GateType.ALUNO);
  const [portalMode, setPortalMode] = useState<PortalMode>(PortalMode.LOGIN);
  const [screenState, setScreenState] = useState<'WELCOME' | 'FORM'>('WELCOME');
  
  // General Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  
  // Student Specific
  const [studentPhone, setStudentPhone] = useState('');
  const [studentSchoolCode, setStudentSchoolCode] = useState('');
  const [studentTurma, setStudentTurma] = useState('');
  const [schoolClasses, setSchoolClasses] = useState<string[]>([]);
  const [verifyingSchool, setVerifyingSchool] = useState(false);
  const [verifiedSchoolName, setVerifiedSchoolName] = useState<string | null>(null);
  
  // School Specific
  const [schoolName, setSchoolName] = useState('');
  const [schoolAddress, setSchoolAddress] = useState('');
  const [schoolStreet, setSchoolStreet] = useState('');
  const [schoolCity, setSchoolCity] = useState('');
  const [schoolState, setSchoolState] = useState('');
  const [schoolCep, setSchoolCep] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Automatic School Verification effect
  React.useEffect(() => {
    const checkSchool = async () => {
      const code = studentSchoolCode.trim().toUpperCase();
      if (code.length === 9) {
        setVerifyingSchool(true);
        setError(null);
        try {
          const info = await getSchoolInfoAndClasses(code);
          if (info) {
            setVerifiedSchoolName(info.schoolName);
            setSchoolClasses(info.turmas || []);
            if (info.turmas && info.turmas.length > 0) {
              setStudentTurma(info.turmas[0]);
            } else {
              setStudentTurma('');
            }
          } else {
            setVerifiedSchoolName(null);
            setSchoolClasses([]);
            setStudentTurma('');
            setError('Código de escola inválido ou não cadastrado.');
          }
        } catch (e) {
          console.error("Erro ao verificar escola:", e);
        } finally {
          setVerifyingSchool(false);
        }
      } else {
        setVerifiedSchoolName(null);
        setSchoolClasses([]);
        setStudentTurma('');
      }
    };
    checkSchool();
  }, [studentSchoolCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (portalMode === PortalMode.LOGIN) {
        // --- LOGIN FLOW ---
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const dbProfile = await fetchFirebaseUserProfile(cred.user.uid);
        
        if (!dbProfile) {
          if (gateType === GateType.ESCOLA) {
            await auth.signOut();
            setError('Esta conta não possui um perfil de educador configurado.');
            setLoading(false);
            return;
          }
          // Fallback if no db profile exists yet
          const fallbackProfile: UserProfile = {
            name: cred.user.displayName || email.split('@')[0],
            nickname: cred.user.displayName?.split(' ')[0] || email.split('@')[0],
            defaultArea: KnowledgeArea.BASIC
          };
          onAuthSuccess(fallbackProfile, cred.user.uid, 'aluno');
          return;
        }

        const isSchoolAccount = dbProfile.userType === 'escola' || 
                                Boolean(dbProfile.schoolName || dbProfile.schoolPhone || dbProfile.schoolAddress);
        const resolvedUserType: 'aluno' | 'escola' = dbProfile.userType 
          ? dbProfile.userType 
          : (isSchoolAccount ? 'escola' : 'aluno');

        // Self-heal Firestore profile if userType was missing
        if (dbProfile.userType !== resolvedUserType) {
          saveFirebaseUserProfile(cred.user.uid, { userType: resolvedUserType }).catch(() => {});
        }

        if (gateType === GateType.ALUNO && resolvedUserType !== 'aluno') {
          await auth.signOut();
          setError('Esta conta está cadastrada como educador. Por favor, acesse pelo portal de Educador.');
          setLoading(false);
          return;
        }
        if (gateType === GateType.ESCOLA && resolvedUserType !== 'escola') {
          await auth.signOut();
          setError('Esta conta está cadastrada como estudante. Por favor, acesse pelo portal de Estudante.');
          setLoading(false);
          return;
        }

        const formattedProfile: UserProfile = {
          name: resolvedUserType === 'escola' ? (dbProfile.schoolName || dbProfile.name) : dbProfile.name,
          nickname: dbProfile.nickname || dbProfile.name.split(' ')[0],
          defaultArea: dbProfile.defaultArea || KnowledgeArea.BASIC,
          avatar: dbProfile.avatar
        };

        onAuthSuccess(formattedProfile, cred.user.uid, resolvedUserType, dbProfile.schoolCode);
        
      } else {
        // --- SIGNUP FLOW ---
        if (gateType === GateType.ALUNO) {
          // Student Signup
          if (!name || !birthDate || !email || !password || !studentSchoolCode || !studentPhone) {
            setError('Por favor, preencha todos os campos obrigatórios.');
            setLoading(false);
            return;
          }

          const code = studentSchoolCode.trim().toUpperCase();
          const schoolInfo = await getSchoolInfoAndClasses(code);
          if (!schoolInfo) {
            setError('O código de escola informado não existe ou é inválido. Para criar uma conta de aluno, é obrigatório informar um código de escola válido fornecido por sua instituição.');
            setLoading(false);
            return;
          }

          if (schoolClasses.length > 0 && !studentTurma) {
            setError('Por favor, selecione sua turma de estudo.');
            setLoading(false);
            return;
          }

          const cred = await createUserWithEmailAndPassword(auth, email, password);
          const nickname = name.split(' ')[0];

          await saveFirebaseUserProfile(cred.user.uid, {
            uid: cred.user.uid,
            name,
            nickname,
            email,
            birthDate,
            phone: studentPhone,
            schoolCode: studentSchoolCode,
            turma: studentTurma || 'Geral',
            userType: 'aluno',
            defaultArea: KnowledgeArea.BASIC,
            createdAt: new Date().toISOString()
          });

          const formattedProfile: UserProfile = {
            name,
            nickname,
            defaultArea: KnowledgeArea.BASIC
          };

          onAuthSuccess(formattedProfile, cred.user.uid, 'aluno', studentSchoolCode);
        } else {
          // School Signup
          if (!name || !schoolName || !schoolStreet || !schoolCity || !schoolState || !schoolCep || !schoolPhone || !email || !password) {
            setError('Por favor, preencha todos os campos obrigatórios.');
            setLoading(false);
            return;
          }

          // Validation: Director's name must have at least 2 words
          const nameWords = name.trim().split(/\s+/);
          if (nameWords.length < 2) {
            setError('O nome do diretor deve conter no mínimo 2 palavras.');
            setLoading(false);
            return;
          }

          // Validation: Phone digits length must be between 10 and 11
          const phoneDigits = schoolPhone.replace(/\D/g, '');
          if (phoneDigits.length < 10 || phoneDigits.length > 11) {
            setError('O telefone da escola deve conter entre 10 e 11 dígitos.');
            setLoading(false);
            return;
          }

          // Validation: CEP digits length must be exactly 8
          const cepDigits = schoolCep.replace(/\D/g, '');
          if (cepDigits.length !== 8) {
            setError('O CEP da escola deve conter exatamente 8 dígitos.');
            setLoading(false);
            return;
          }

          const cred = await createUserWithEmailAndPassword(auth, email, password);
          const generatedCode = generateSchoolCode();
          const fullAddress = `${schoolStreet}, ${schoolCity} - ${schoolState}, CEP: ${schoolCep}`;

          await saveFirebaseUserProfile(cred.user.uid, {
            uid: cred.user.uid,
            name, // Admin Name
            nickname: name.split(' ')[0],
            email,
            schoolName,
            schoolAddress: fullAddress,
            schoolStreet,
            schoolCity,
            schoolState,
            schoolCep,
            schoolPhone,
            schoolCode: generatedCode,
            userType: 'escola',
            createdAt: new Date().toISOString()
          });

          const formattedProfile: UserProfile = {
            name: schoolName,
            nickname: schoolName,
            defaultArea: KnowledgeArea.BASIC
          };

          onAuthSuccess(formattedProfile, cred.user.uid, 'escola', generatedCode);
        }
      }
    } catch (err: any) {
      const isKnownUserError = [
        'auth/email-already-in-use',
        'auth/weak-password',
        'auth/invalid-credential',
        'auth/user-not-found',
        'auth/wrong-password'
      ].includes(err.code) || 
      err.message?.includes('auth/email-already-in-use') ||
      err.message?.includes('auth/invalid-credential');

      if (!isKnownUserError) {
        console.error(err);
      } else {
        console.warn('Auth validation issue:', err.code || err.message);
      }

      if (err.code === 'auth/email-already-in-use' || err.message?.includes('auth/email-already-in-use')) {
        setError('Este endereço de e-mail já está sendo utilizado.');
      } else if (err.code === 'auth/weak-password') {
        setError('A senha deve conter no mínimo 6 caracteres.');
      } else if (err.code === 'auth/invalid-credential' || err.message?.includes('auth/invalid-credential') || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('E-mail ou senha incorretos. Verifique suas credenciais.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('O provedor de login por e-mail não está ativado no Firebase.');
      } else {
        setError('Ocorreu um erro ao processar sua autenticação. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    const guestProfile: UserProfile = {
      name: 'Estudante Convidado',
      nickname: 'Convidado',
      defaultArea: KnowledgeArea.BASIC
    };
    onAuthSuccess(guestProfile, 'guest', 'aluno');
  };

  return (
    <div id="portal-gateway-root" className="animate-fadeIn w-full max-w-4xl mx-auto py-4 space-y-8">

      {/* Main card */}
      <div className="bg-white dark:bg-brand-darkSurface rounded-[2.5rem] border border-gray-200 dark:border-brand-darkBorder p-8 md:p-12 shadow-xl relative overflow-hidden transition-colors duration-300">
        
        {/* Decorative backdrop glow */}
        <div className="absolute -top-12 -right-12 w-80 h-80 bg-brand-primary/10 rounded-full blur-[80px] pointer-events-none" />
        
        <div className="max-w-2xl mx-auto space-y-8 relative z-10">
          
          {screenState === 'WELCOME' ? (
            <div className="space-y-8">
              {/* Header Branding */}
              <div className="text-center space-y-3 animate-fadeIn">
                <div className="flex justify-center">
                  <img 
                    src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
                    alt="Donome Logo" 
                    className="w-16 h-16 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-brand-black dark:text-white tracking-tight">
                  Seja bem-vindo!
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium max-w-md mx-auto leading-relaxed">
                  Escolha uma das opções abaixo para acessar o ecossistema Donome.
                </p>
              </div>

              {/* Two clear option buttons/cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-fadeIn pt-4 max-w-2xl mx-auto">
                {/* Student Option */}
                <div className="flex flex-col items-center gap-4 w-full max-w-[260px] mx-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setGateType(GateType.ALUNO);
                      setScreenState('FORM');
                      setPortalMode(PortalMode.LOGIN);
                      setError(null);
                    }}
                    className="w-full aspect-[4/3] bg-gray-50 dark:bg-brand-darkBg hover:bg-violet-500/5 dark:hover:bg-violet-500/10 rounded-2xl border border-gray-200 dark:border-brand-darkBorder hover:border-violet-500/30 transition-all cursor-pointer relative overflow-hidden shadow-sm group"
                  >
                    <img 
                      src={studentImg} 
                      alt="Estudante" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGateType(GateType.ALUNO);
                      setScreenState('FORM');
                      setPortalMode(PortalMode.LOGIN);
                      setError(null);
                    }}
                    className="flex items-center gap-2 text-sm md:text-base font-black text-brand-black dark:text-white hover:text-brand-primary dark:hover:text-violet-400 transition-colors cursor-pointer group/btn"
                  >
                    <GraduationCap size={18} className="text-violet-600 dark:text-violet-400 group-hover/btn:scale-110 transition-transform" />
                    <span>Sou estudante</span>
                  </button>
                </div>

                {/* Educator Option */}
                <div className="flex flex-col items-center gap-4 w-full max-w-[260px] mx-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setGateType(GateType.ESCOLA);
                      setScreenState('FORM');
                      setPortalMode(PortalMode.LOGIN);
                      setError(null);
                    }}
                    className="w-full aspect-[4/3] bg-gray-50 dark:bg-brand-darkBg hover:bg-violet-500/5 dark:hover:bg-violet-500/10 rounded-2xl border border-gray-200 dark:border-brand-darkBorder hover:border-violet-500/30 transition-all cursor-pointer relative overflow-hidden shadow-sm group"
                  >
                    <img 
                      src={educatorImg} 
                      alt="Educador" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGateType(GateType.ESCOLA);
                      setScreenState('FORM');
                      setPortalMode(PortalMode.LOGIN);
                      setError(null);
                    }}
                    className="flex items-center gap-2 text-sm md:text-base font-black text-brand-black dark:text-white hover:text-brand-primary dark:hover:text-violet-400 transition-colors cursor-pointer group/btn"
                  >
                    <School size={18} className="text-violet-600 dark:text-violet-400 group-hover/btn:scale-110 transition-transform" />
                    <span>Sou educador</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-8 animate-fadeIn relative">
              
              {/* Back to welcome action */}
              <button
                type="button"
                onClick={() => setScreenState('WELCOME')}
                className="absolute left-0 top-0 flex items-center gap-1.5 text-xs font-black text-gray-400 hover:text-brand-primary dark:hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft size={16} />
                Voltar
              </button>

              {/* Header Branding */}
              <div className="text-center space-y-3 pt-6">
                <div className="flex justify-center">
                  <img 
                    src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
                    alt="Donome Logo" 
                    className="w-12 h-12 object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <h2 className="text-2xl md:text-3xl font-black text-brand-black dark:text-white tracking-tight">
                  {portalMode === PortalMode.LOGIN ? 'Entrar' : 'Criar Conta'}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium max-w-md mx-auto leading-relaxed">
                  {gateType === GateType.ALUNO 
                    ? 'Acesse ou crie sua conta de estudante para iniciar sua jornada de aprendizado.'
                    : 'Acesse ou crie a conta administrativa de sua instituição de ensino.'}
                </p>
              </div>

              {/* Login vs Signup Tab Toggle */}
              <div className="flex justify-center gap-6 border-b border-gray-200 dark:border-brand-darkBorder pb-4">
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode(PortalMode.LOGIN);
                    setError(null);
                  }}
                  className={`font-black text-sm pb-2 relative transition-all cursor-pointer ${
                    portalMode === PortalMode.LOGIN
                      ? 'text-brand-black dark:text-white'
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                  }`}
                >
                  Entrar
                  {portalMode === PortalMode.LOGIN && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary rounded-full" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode(PortalMode.SIGNUP);
                    setError(null);
                  }}
                  className={`font-black text-sm pb-2 relative transition-all cursor-pointer ${
                    portalMode === PortalMode.SIGNUP
                      ? 'text-brand-black dark:text-white'
                      : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
                  }`}
                >
                  Criar Conta
                  {portalMode === PortalMode.SIGNUP && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary rounded-full" />
                  )}
                </button>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/25 rounded-2xl flex items-start gap-3 text-red-500 text-xs md:text-sm font-semibold">
                  <AlertCircle size={18} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Form container */}
              <form onSubmit={handleSubmit} className="space-y-6">
                
                {/* COMMON FIELDS: Email & Password (Required for all flows) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">E-mail de Acesso *</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                        <Mail size={18} />
                      </span>
                      <input 
                        type="email" 
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="email@exemplo.com"
                        className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Senha de Acesso *</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                        <Lock size={18} />
                      </span>
                      <input 
                        type="password" 
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="No mínimo 6 caracteres"
                        className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* --- SIGNUP FLOW SPECIFICS --- */}
                {portalMode === PortalMode.SIGNUP && (
                  <div className="space-y-6 animate-fadeIn">
                    
                    {/* 1. STUDENT REGISTRATION FORM */}
                    {gateType === GateType.ALUNO ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-1.5 col-span-1 md:col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nome Completo *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <User size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Ex: Pedro Henrique Silva"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Data de Nascimento *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <Calendar size={18} />
                            </span>
                            <input 
                              type="date" 
                              required
                              value={birthDate}
                              onChange={(e) => setBirthDate(e.target.value)}
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Código de Acesso da Escola *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <School size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={studentSchoolCode}
                              onChange={(e) => setStudentSchoolCode(e.target.value.toUpperCase())}
                              placeholder="Código fornecido por sua escola"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                          {verifyingSchool && (
                            <div className="text-[10px] font-bold text-gray-400 mt-1 flex items-center gap-1.5">
                              <Loader2 size={12} className="animate-spin text-brand-primary shrink-0" />
                              Verificando código escolar...
                            </div>
                          )}
                          {verifiedSchoolName && (
                            <div className="text-[10px] font-bold text-emerald-500 mt-1 flex items-center gap-1">
                              <span>✓ Escola: {verifiedSchoolName}</span>
                            </div>
                          )}
                        </div>

                        {/* Class Dropdown Selection */}
                        {verifiedSchoolName && (
                          <div className="space-y-1.5 col-span-1 md:col-span-2 animate-fadeIn">
                            <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Sua Turma *</label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                                <GraduationCap size={18} />
                              </span>
                              {schoolClasses.length > 0 ? (
                                <select
                                  required
                                  value={studentTurma}
                                  onChange={(e) => setStudentTurma(e.target.value)}
                                  className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white appearance-none cursor-pointer"
                                >
                                  {schoolClasses.map((turmaOption) => (
                                    <option key={turmaOption} value={turmaOption}>
                                      {turmaOption}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <div className="w-full bg-amber-500/5 border border-amber-500/20 py-3.5 pl-11 pr-4 rounded-xl text-xs font-semibold text-amber-600 dark:text-amber-400">
                                  Esta escola não possui turmas cadastradas. Cadastrando como "Geral".
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="space-y-1.5 col-span-1 md:col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Número de Telefone (Celular) *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <Phone size={18} />
                            </span>
                            <input 
                              type="tel" 
                              required
                              value={studentPhone}
                              onChange={(e) => setStudentPhone(formatPhone(e.target.value))}
                              placeholder="Ex: (11) 99999-9999"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      
                      // 2. SCHOOL REGISTRATION FORM
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fadeIn">
                        <div className="space-y-1.5 col-span-1 md:col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nome do Diretor / Responsável Administrativo *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <User size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Nome do administrador da conta"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nome Oficial da Escola *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <School size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={schoolName}
                              onChange={(e) => setSchoolName(e.target.value)}
                              placeholder="Ex: Colégio Estadual Dom Pedro I"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Telefone / Número de Contato da Escola *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <Phone size={18} />
                            </span>
                            <input 
                              type="tel" 
                              required
                              value={schoolPhone}
                              onChange={(e) => setSchoolPhone(formatPhone(e.target.value))}
                              placeholder="Ex: (11) 3344-5566"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5 col-span-1 md:col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Endereço (Rua, Número, Bairro) *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <MapPin size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={schoolStreet}
                              onChange={(e) => setSchoolStreet(e.target.value)}
                              placeholder="Ex: Av. Paulista, 1000 - Bela Vista"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5 col-span-1">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">CEP *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <MapPin size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={schoolCep}
                              onChange={(e) => setSchoolCep(formatCEP(e.target.value))}
                              placeholder="Ex: 01310-100"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5 col-span-1">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Estado *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <MapPin size={18} />
                            </span>
                            <select
                              required
                              value={schoolState}
                              onChange={(e) => setSchoolState(e.target.value)}
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white appearance-none cursor-pointer"
                            >
                              <option value="" disabled>Selecione</option>
                              {BRAZIL_STATES.map((st) => (
                                <option key={st.uf} value={st.uf} className="text-brand-black dark:text-white bg-white dark:bg-brand-darkBg">
                                  {st.uf} - {st.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1.5 col-span-1 md:col-span-2">
                          <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Cidade *</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                              <MapPin size={18} />
                            </span>
                            <input 
                              type="text" 
                              required
                              value={schoolCity}
                              onChange={(e) => setSchoolCity(e.target.value)}
                              placeholder="Ex: São Paulo"
                              className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 mt-4 bg-brand-primary hover:bg-brand-primaryHover text-[var(--brand-primary-foreground,#FFFFFF)] rounded-2xl font-bold text-sm uppercase tracking-wider shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <span>
                        {portalMode === PortalMode.LOGIN
                          ? 'Entrar'
                          : gateType === GateType.ALUNO
                          ? 'Criar minha Conta de Estudante'
                          : 'Criar minha Conta de Educador'}
                      </span>
                      <LogIn size={18} />
                    </>
                  )}
                </button>

              </form>

              {/* Guest Access Option for students */}
              {portalMode === PortalMode.LOGIN && gateType === GateType.ALUNO && (
                <div className="text-center pt-2">
                  <div className="relative flex items-center justify-center py-4">
                    <div className="absolute inset-x-0 border-t border-gray-200 dark:border-brand-darkBorder" />
                    <span className="relative px-3 text-[9px] font-black uppercase tracking-widest text-gray-400 bg-white dark:bg-brand-darkSurface">OU</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleGuestLogin}
                    className="text-xs font-black text-gray-500 dark:text-gray-400 hover:text-brand-primary dark:hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer underline mx-auto"
                  >
                    <img 
                      src={isDarkMode ? "https://lh3.googleusercontent.com/d/1DzALlQVyslL5djn1at5Cy58fxyRop1lt" : "https://lh3.googleusercontent.com/d/1ERpu_tFyyG5mjFMkblG_e0Pv8A4LIk3Q"} 
                      alt="Donome Logo" 
                      className="w-6 h-6 object-contain shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    Estudar sem login de escola (Entrar como Convidado)
                  </button>
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default PortalGateway;
