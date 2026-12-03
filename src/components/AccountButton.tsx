import {useEffect, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  ChevronDown,
  Loader2,
  LogOut,
  Navigation,
  User as UserIcon,
} from 'lucide-react';

interface AccountButtonProps {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  hiddenOnMobile?: boolean;
  showProfileSphere?: boolean;
  onToggleProfileSphere?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

function GoogleGlyph() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12z"
      />
      <path
        fill="#34A853"
        d="M3.5 7.4l3.2 2.3C7.5 7.6 9.6 6 12 6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4c-3.7 0-6.9 2.1-8.5 5z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.6c2.6 0 4.9-.9 6.5-2.4l-3-2.5c-.8.6-1.9 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2l-3.2 2.5c1.6 3.3 5 5.6 8.9 5.6z"
      />
      <path
        fill="#4285F4"
        d="M21.5 13H12v3.9h5.5c-.3 1.2-1 2.2-2 2.9l3 2.5c1.8-1.6 3-4.1 3-7.3 0-.7-.1-1.4-.1-2z"
      />
    </svg>
  );
}

export function getInitials(user: User | null): string {
  const source = user?.displayName || user?.email || 'U';
  const parts = source.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AccountButton({
  user,
  authReady,
  isSigningIn,
  authError,
  hiddenOnMobile = false,
  showProfileSphere = false,
  onToggleProfileSphere,
  onSignIn,
  onSignOut,
}: AccountButtonProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [corsMode, setCorsMode] = useState<'anonymous' | 'none'>('anonymous');
  const [imgFailed, setImgFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCorsMode('anonymous');
    setImgFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(ev.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleImgError = () => {
    if (corsMode === 'anonymous') {
      setCorsMode('none');
    } else {
      setImgFailed(true);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`fixed top-4 right-4 z-40 flex flex-col items-end gap-2 ${
        hiddenOnMobile ? 'hidden md:flex' : ''
      }`}
    >
      {!authReady ? (
        <div className="h-10 px-3.5 rounded-full cartographic-glass flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          <span className="hidden sm:inline">Conta...</span>
        </div>
      ) : user ? (
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-label="Conta Google conectada"
          title={user.displayName || user.email || 'Conta Google'}
          className="h-10 pl-1.5 pr-3 rounded-full cartographic-glass flex items-center gap-2 hover:brightness-98 dark:hover:brightness-110 transition-all"
        >
          {user.photoURL && !imgFailed ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Foto do perfil Google'}
              crossOrigin={corsMode === 'anonymous' ? 'anonymous' : undefined}
              referrerPolicy="no-referrer"
              onError={handleImgError}
              className="w-7 h-7 rounded-full object-cover border border-sky-500/40 shrink-0"
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(user)}
            </span>
          )}
          <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[140px] truncate">
            {user.displayName?.split(' ')[0] || 'Minha Conta'}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onSignIn}
          disabled={isSigningIn}
          aria-label="Entrar com conta Google"
          className="h-10 px-3.5 rounded-full cartographic-glass flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:brightness-98 dark:hover:brightness-110 disabled:opacity-60 transition-all"
        >
          {isSigningIn ? (
            <Loader2 className="w-4 h-4 animate-spin text-sky-600 shrink-0" />
          ) : (
            <GoogleGlyph />
          )}
          <span>{isSigningIn ? 'Conectando...' : 'Entrar com Google'}</span>
        </button>
      )}

      {menuOpen && user && (
        <div className="w-72 cartographic-glass rounded-2xl p-3.5 text-slate-900 dark:text-slate-100 space-y-3">
          <div className="flex items-center gap-3">
            {user.photoURL && !imgFailed ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Foto do perfil Google'}
                crossOrigin={corsMode === 'anonymous' ? 'anonymous' : undefined}
                referrerPolicy="no-referrer"
                onError={handleImgError}
                className="w-11 h-11 rounded-full object-cover border border-sky-500/40 shrink-0"
              />
            ) : (
              <span className="w-11 h-11 rounded-full bg-sky-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
                {getInitials(user)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">
                {user.displayName || 'Usuário Google'}
              </div>
              {user.email && (
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {user.email}
                </div>
              )}
            </div>
          </div>

          <div className="px-2.5 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2 leading-snug">
            <UserIcon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>
              Sua foto 3D fica visível por 75 seg no mapa e volta após 15 min na
              flecha normal.
            </span>
          </div>

          {onToggleProfileSphere && (
            <button
              type="button"
              onClick={onToggleProfileSphere}
              className="w-full min-h-[40px] px-3 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>
                {showProfileSphere
                  ? 'Alternar para flecha agora'
                  : 'Mostrar foto no mapa agora'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onSignOut();
            }}
            className="w-full min-h-[40px] px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair da conta</span>
          </button>
        </div>
      )}

      {authError && (
        <div className="max-w-[260px] bg-rose-50 dark:bg-rose-950/90 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 rounded-xl shadow-lg px-3 py-2 text-xs leading-snug">
          {authError}
        </div>
      )}
    </div>
  );
}
