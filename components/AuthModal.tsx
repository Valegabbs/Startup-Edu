import React, { useState, useEffect } from 'react';
import { 
  X, 
  LogIn, 
  Mail, 
  Lock, 
  User, 
  Calendar, 
  Sparkles, 
  AlertCircle,
  Loader2,
  CheckCircle,
  ArrowRight,
  School,
  GraduationCap
} from 'lucide-react';
import { 
  auth, 
  googleProvider, 
  saveFirebaseUserProfile, 
  fetchFirebaseUserProfile,
  getSchoolInfoAndClasses,
  determineUserType
} from '../services/firebase';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut
} from 'firebase/auth';
import { KnowledgeArea, UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (profile: UserProfile, firebaseUid: string, userType?: 'aluno' | 'escola', schoolCode?: string) => void;
  isDarkMode: boolean;
  isMandatory?: boolean; // When true, closing redirects or halts resultado visualization
  onCancelMandatory?: () => void;
}

enum AuthMode {
  LOGIN = 'LOGIN',
  SIGNUP = 'SIGNUP',
  GOOGLE_SETUP = 'GOOGLE_SETUP' // Google authenticated, need Name & BirthDate
}

const AuthModal: React.FC<AuthModalProps> = ({ 
  isOpen, 
  onClose, 
  onAuthSuccess, 
  isDarkMode,
  isMandatory = false,
  onCancelMandatory
}) => {
  const [mode, setMode] = useState<AuthMode>(AuthMode.LOGIN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleUser, setGoogleUser] = useState<{ uid: string; email: string } | null>(null);

  const [studentSchoolCode, setStudentSchoolCode] = useState('');
  const [studentTurma, setStudentTurma] = useState('');
  const [schoolClasses, setSchoolClasses] = useState<string[]>([]);
  const [verifyingSchool, setVerifyingSchool] = useState(false);
  const [verifiedSchoolName, setVerifiedSchoolName] = useState<string | null>(null);

  // Automatic School Verification effect
  useEffect(() => {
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

  // Reset fields when opening/closing
  useEffect(() => {
    if (isOpen) {
      setError(null);
      setLoading(false);
      setGoogleUser(null);
      setMode(AuthMode.LOGIN);
      setStudentSchoolCode('');
      setStudentTurma('');
      setSchoolClasses([]);
      setVerifyingSchool(false);
      setVerifiedSchoolName(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user already has a complete profile in Firestore
      const dbProfile = await fetchFirebaseUserProfile(user.uid);
      if (dbProfile && dbProfile.birthDate) {
        // Complete profile already exists
        const formattedProfile: UserProfile = {
          name: dbProfile.name,
          nickname: dbProfile.nickname || dbProfile.name.split(' ')[0],
          defaultArea: dbProfile.defaultArea || KnowledgeArea.BASIC,
          avatar: dbProfile.avatar || user.photoURL || undefined
        };
        onAuthSuccess(formattedProfile, user.uid);
        onClose();
      } else {
        // Missing name/birthdate details (the special Google setup screen)
        setGoogleUser({
          uid: user.uid,
          email: user.email || ''
        });
        setName(user.displayName || '');
        setMode(AuthMode.GOOGLE_SETUP);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/popup-blocked') {
        setError('O pop-up de login foi bloqueado pelo navegador. Por favor, permita pop-ups para fazer login com o Google.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('O provedor de login do Google não está ativado no Console do Firebase. Por favor, ative o método de login "Google" no console do Firebase (Authentication > Sign-in method).');
      } else {
        setError('Erro ao fazer login com o Google. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === AuthMode.LOGIN) {
        // Login Flow
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const dbProfile = await fetchFirebaseUserProfile(cred.user.uid);
        
        let formattedProfile: UserProfile = {
          name: cred.user.displayName || email.split('@')[0],
          nickname: cred.user.displayName?.split(' ')[0] || email.split('@')[0],
          defaultArea: KnowledgeArea.BASIC
        };

        if (dbProfile) {
          const resolvedUserType = determineUserType(dbProfile);

          if (dbProfile.userType !== resolvedUserType) {
            saveFirebaseUserProfile(cred.user.uid, { userType: resolvedUserType }).catch(() => {});
          }

          if (resolvedUserType === 'escola') {
            await auth.signOut();
            setError('Esta conta está cadastrada como educador. Por favor, acesse pelo portal de Educador.');
            setLoading(false);
            return;
          }

          formattedProfile = {
            name: dbProfile.name,
            nickname: dbProfile.nickname || dbProfile.name.split(' ')[0],
            defaultArea: dbProfile.defaultArea || KnowledgeArea.BASIC,
            avatar: dbProfile.avatar
          };
          onAuthSuccess(formattedProfile, cred.user.uid, resolvedUserType, dbProfile.schoolCode);
        } else {
          onAuthSuccess(formattedProfile, cred.user.uid);
        }
        onClose();
      } else if (mode === AuthMode.SIGNUP) {
        // Signup Flow
        if (!name || !birthDate || !studentSchoolCode) {
          setError('Por favor, preencha todos os campos obrigatórios incluindo o código da escola.');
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
        
        // Save profile to Firestore
        await saveFirebaseUserProfile(cred.user.uid, {
          uid: cred.user.uid,
          name,
          nickname,
          email,
          birthDate,
          schoolCode: code,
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

        onAuthSuccess(formattedProfile, cred.user.uid, 'aluno', code);
        onClose();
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
        setError('O provedor de login por E-mail e Senha não está ativado no Console do Firebase. Por favor, ative o método de login "E-mail/senha" no console do Firebase (Authentication > Sign-in method).');
      } else {
        setError('Ocorreu um erro ao processar sua autenticação. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleUser) return;
    if (!name || !birthDate || !studentSchoolCode) {
      setError('Por favor, defina o seu nome, data de nascimento e o código da escola.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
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

      const nickname = name.split(' ')[0];
      await saveFirebaseUserProfile(googleUser.uid, {
        uid: googleUser.uid,
        name,
        nickname,
        email: googleUser.email,
        birthDate,
        schoolCode: code,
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

      onAuthSuccess(formattedProfile, googleUser.uid, 'aluno', code);
      onClose();
    } catch (err) {
      console.error(err);
      setError('Erro ao salvar as informações adicionais do perfil.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestLogin = () => {
    const guestProfile: UserProfile = {
      name: 'Estudante Convidado',
      nickname: 'Convidado',
      defaultArea: KnowledgeArea.BASIC,
      weeklyEssayGoal: 2
    };
    onAuthSuccess(guestProfile, 'guest');
    onClose();
  };

  const handleCancel = () => {
    if (isMandatory && onCancelMandatory) {
      onCancelMandatory();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      {/* Dynamic backdrop */}
      <div 
        className="absolute inset-0 bg-brand-black/85 backdrop-blur-md animate-fadeIn" 
        onClick={handleCancel}
      />

      {/* Modal surface card */}
      <div className="relative bg-white dark:bg-brand-darkSurface w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-slideUp flex flex-col p-8 border border-gray-200 dark:border-brand-darkBorder max-h-[90vh] overflow-y-auto">
        
        {/* Close icon */}
        <button 
          onClick={handleCancel}
          className="absolute top-6 right-6 p-2 text-gray-400 hover:text-brand-primary dark:hover:text-white transition-colors cursor-pointer"
        >
          <X size={22} />
        </button>

        {/* Branding header in popup */}
        <div className="text-center mb-6 space-y-2">
          <h2 className="text-2xl md:text-3xl font-black text-brand-black dark:text-white tracking-tight">
            {mode === AuthMode.LOGIN ? 'Fazer Login' : 
             mode === AuthMode.SIGNUP ? 'Criar sua Conta' : 'Concluir Cadastro'}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium leading-relaxed max-w-sm mx-auto">
            Isso é para guardar um histórico estruturado das suas redações, correções, tirar dúvidas e permitir que você crie insights pedagógicos e faça revisões organizadas.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex flex-col gap-3 text-red-500 text-sm font-semibold">
            <div className="flex items-start gap-3">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {error.includes('não está ativado no Console do Firebase') && (
              <div className="mt-2 p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/10 text-brand-black dark:text-white flex flex-col gap-2">
                <p className="text-xs font-bold flex items-center gap-1">
                  <Sparkles size={14} className="text-brand-primary animate-pulse" />
                  Dica de Acesso Rápido:
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-normal leading-relaxed">
                  Você não precisa configurar o Firebase agora para testar. Clique abaixo para entrar como Convidado e utilizar todos os recursos da plataforma salvando seu progresso localmente!
                </p>
                <button
                  type="button"
                  onClick={handleGuestLogin}
                  className="w-full py-2.5 mt-1 bg-brand-primary hover:bg-brand-primaryHover text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm active:scale-[0.98]"
                >
                  Entrar como Convidado
                </button>
              </div>
            )}
          </div>
        )}

        {/* GOOGLE SETUP SPECIFIC FORM */}
        {mode === AuthMode.GOOGLE_SETUP ? (
          <form onSubmit={handleGoogleSetupSubmit} className="space-y-5">
            <div className="p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/10 text-sm font-semibold text-brand-primary text-center">
              E-mail verificado pelo Google! Agora, por favor, nos informe apenas seu nome e data de nascimento para criar seu painel de bordo.
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Nome Completo</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                  <User size={18} />
                </span>
                <input 
                  type="text" 
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Data de Nascimento</label>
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
              <div className="space-y-1.5 animate-fadeIn">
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

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-brand-primary hover:bg-brand-primaryHover text-[var(--brand-primary-foreground,#FFFFFF)] rounded-2xl font-bold text-sm uppercase tracking-wider shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <>Concluir e Acessar <ArrowRight size={18} /></>}
            </button>
          </form>
        ) : (
          <div className="space-y-6">
            
            {/* GOOGLE SIGN IN BUTTON */}
            <button 
              onClick={handleGoogleSignIn}
              disabled={loading}
              type="button"
              className="w-full py-4 px-6 bg-white dark:bg-brand-darkBg hover:bg-gray-50 dark:hover:bg-brand-darkBorder border border-gray-200 dark:border-brand-darkBorder rounded-2xl font-bold text-sm text-brand-black dark:text-white transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow active:scale-[0.99] cursor-pointer"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.08H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.92l2.85-2.22.81-.6z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.08l3.66 2.84c.87-2.6 3.3-4.54 6.16-4.54z" />
              </svg>
              <span>{mode === AuthMode.LOGIN ? 'Entrar com o Google' : 'Criar Conta com o Google'}</span>
            </button>

            <div className="relative flex items-center justify-center py-2">
              <div className="absolute inset-x-0 border-t border-gray-200 dark:border-brand-darkBorder" />
              <span className="relative px-4 text-[10px] font-black uppercase tracking-widest text-gray-400 bg-white dark:bg-brand-darkSurface">OU</span>
            </div>

            {/* EMAIL AND PASSWORD FORM */}
            <form onSubmit={handleEmailAuth} className="space-y-4">
              
              {/* Optional Name fields in signup */}
              {mode === AuthMode.SIGNUP && (
                <>
                  <div className="space-y-1.5">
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
                        placeholder="Ex: Gabriel Luz"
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
                    <div className="space-y-1.5 animate-fadeIn">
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
                </>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-gray-400">Endereço de E-mail *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-gray-400">
                    <Mail size={18} />
                  </span>
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="estudante@donome.com"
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
                    placeholder="Mínimo de 6 caracteres"
                    className="w-full bg-gray-50 dark:bg-brand-darkBg border border-gray-200 dark:border-brand-darkBorder py-3.5 pl-11 pr-4 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary transition-all text-brand-black dark:text-white"
                  />
                </div>
              </div>

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 mt-2 bg-brand-primary hover:bg-brand-primaryHover text-[var(--brand-primary-foreground,#FFFFFF)] rounded-2xl font-bold text-sm uppercase tracking-wider shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : (
                  <>
                    <span>{mode === AuthMode.LOGIN ? 'Entrar na Plataforma' : 'Criar Conta Escolar'}</span>
                    <LogIn size={18} />
                  </>
                )}
              </button>

            </form>

            <div className="text-center pt-2 flex flex-col gap-4">
              <button
                type="button"
                onClick={() => setMode(mode === AuthMode.LOGIN ? AuthMode.SIGNUP : AuthMode.LOGIN)}
                className="text-xs font-bold text-brand-primary hover:underline"
              >
                {mode === AuthMode.LOGIN ? 'Ainda não tem conta? Crie uma gratuitamente' : 'Já possui uma conta? Faça login aqui'}
              </button>

              <div className="relative flex items-center justify-center py-1">
                <div className="absolute inset-x-0 border-t border-gray-200 dark:border-brand-darkBorder" />
                <span className="relative px-3 text-[9px] font-black uppercase tracking-widest text-gray-400 bg-white dark:bg-brand-darkSurface">OU</span>
              </div>

              <button
                type="button"
                onClick={handleGuestLogin}
                className="text-xs font-black text-gray-500 dark:text-gray-400 hover:text-brand-primary dark:hover:text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer underline py-1"
              >
                <Sparkles size={13} className="text-brand-primary animate-pulse" />
                Continuar como Convidado (Testar Sem Login)
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default AuthModal;
