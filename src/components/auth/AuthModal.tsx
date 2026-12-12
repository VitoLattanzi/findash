'use client';

import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, LogIn, Mail, UserPlus, X, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useOverlayLock } from '@/hooks/useOverlayLock';

type AuthTab = 'login' | 'register' | 'reset';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: AuthTab;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'login',
}) => {
  useOverlayLock(isOpen);
  const { signIn, signUp, resetPassword, isConfigured } = useAuth();
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email.trim()) {
      setErrorMsg('Ingresá un correo electrónico válido.');
      return;
    }

    setSubmitting(true);
    try {
      if (tab === 'login') {
        const { error } = await signIn(email, password);
        if (error) {
          setErrorMsg(error);
        } else {
          setSuccessMsg('Sesión iniciada correctamente. Sincronizando preferencias...');
          setTimeout(onClose, 700);
        }
      } else if (tab === 'register') {
        if (password.length < 6) {
          setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
          setSubmitting(false);
          return;
        }
        const { error } = await signUp(email, password, displayName);
        if (error) {
          setErrorMsg(error);
        } else {
          setSuccessMsg('Cuenta creada. Revisá tu correo para confirmar la dirección si se solicita.');
        }
      } else {
        const { error } = await resetPassword(email);
        if (error) {
          setErrorMsg(error);
        } else {
          setSuccessMsg('Te enviamos un enlace de recuperación a tu correo.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[85]"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-[86] flex items-center justify-center p-3 sm:p-5 pointer-events-none">
        <div
          className="pointer-events-auto bg-card border border-line rounded-xl shadow-2xl w-full max-w-md overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="p-4 sm:p-5 border-b border-line bg-bg2/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-gold text-[18px]">◆</span>
              <div>
                <h3 className="text-[16px] font-display font-semibold text-text">
                  Cuenta FinDash
                </h3>
                <p className="text-[11px] text-dim">
                  Sincronizá layouts, temas, cartera y alertas en la nube
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-lg bg-card hover:bg-bg2 border border-line text-dim hover:text-text transition-colors flex items-center justify-center cursor-pointer"
              aria-label="Cerrar modal"
            >
              <X size={16} />
            </button>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {!isConfigured && (
              <div className="p-3 rounded-lg bg-gold/10 border border-gold/30 text-[11.5px] text-text flex items-start gap-2">
                <AlertCircle size={15} className="text-gold flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="text-gold block">Modo Invitado Local activo</strong>
                  <span className="text-dim">
                    Faltan las variables <code>NEXT_PUBLIC_SUPABASE_URL</code> y{' '}
                    <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en <code>.env.local</code>. Todo sigue
                    funcionando en tu navegador con <code>localStorage</code>.
                  </span>
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-bg2 p-1 rounded-lg border border-line text-[11.5px] font-mono">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`min-h-[40px] sm:min-h-0 py-1.5 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  tab === 'login' ? 'bg-gold text-on-accent font-semibold' : 'text-dim hover:text-text'
                }`}
              >
                <LogIn size={12} />
                <span>Ingresar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`min-h-[40px] sm:min-h-0 py-1.5 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  tab === 'register' ? 'bg-gold text-on-accent font-semibold' : 'text-dim hover:text-text'
                }`}
              >
                <UserPlus size={12} />
                <span>Registro</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('reset');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`min-h-[40px] sm:min-h-0 py-1.5 rounded-md flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  tab === 'reset' ? 'bg-gold text-on-accent font-semibold' : 'text-dim hover:text-text'
                }`}
              >
                <KeyRound size={12} />
                <span>Recuperar</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {tab === 'register' && (
                <div>
                  <label className="text-[11px] font-mono text-dim block mb-1">
                    Nombre visible
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ej: Vito Lattanzi"
                    className="w-full bg-bg2 border border-line rounded-lg px-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] font-mono text-dim block mb-1">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@email.com"
                    className="w-full bg-bg2 border border-line rounded-lg pl-9 pr-3 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              {tab !== 'reset' && (
                <div>
                  <label className="text-[11px] font-mono text-dim block mb-1">
                    Contraseña
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-bg2 border border-line rounded-lg pl-3 pr-10 py-2 text-[16px] sm:text-[13px] text-text focus:outline-none focus:border-gold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                      className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 flex items-center justify-center absolute right-0.5 sm:right-2.5 top-1/2 -translate-y-1/2 text-dim hover:text-gold transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-red/10 border border-red/30 text-[11.5px] text-red">
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div className="p-2.5 rounded-lg bg-teal/10 border border-teal/30 text-[11.5px] text-teal flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[40px] sm:min-h-0 py-2.5 rounded-lg bg-gold hover:bg-gold/90 text-on-accent font-semibold text-[13px] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting
                  ? 'Procesando...'
                  : tab === 'login'
                    ? 'Iniciar sesión'
                    : tab === 'register'
                      ? 'Crear cuenta'
                      : 'Enviar enlace de recuperación'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};
