import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, Home, Users, Calendar, Pill,
  BarChart3, Settings, LogOut, ChevronDown, User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Popover, PopoverContent, PopoverTrigger, SolesIcon } from '../ui';

interface LayoutProps { children: React.ReactNode }

// Icono del odontograma (muelita con cepillo)
const ToothIcon = ({ size = 20, className = '' }: { size?: number; className?: string }) => (
  <img
    src="/images/logo-muelita.svg"
    alt=""
    width={size}
    height={size}
    className={`object-contain ${className}`}
  />
);

const navSections = [
  {
    title: null,
    items: [{ label: 'Dashboard', icon: Home, path: '/' }],
  },
  {
    title: 'Gestión clínica',
    items: [
      { label: 'Pacientes', icon: Users, path: '/patients' },
      { label: 'Odontograma', icon: ToothIcon, path: '/odontogram' },
      { label: 'Citas', icon: Calendar, path: '/appointments' },
      { label: 'Tratamientos', icon: Pill, path: '/treatments' },
    ],
  },
  {
    title: 'Finanzas',
    items: [
      { label: 'Cobranzas', icon: SolesIcon, path: '/debts' },
      { label: 'Reportes', icon: BarChart3, path: '/reports' },
    ],
  },
];

const allNavItems = navSections.flatMap(s => s.items);

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  const isItemActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const currentPage = allNavItems.find(i => isItemActive(i.path))?.label
    ?? (location.pathname.startsWith('/settings') ? 'Configuración'
      : location.pathname.startsWith('/profile') ? 'Mi Perfil'
      : 'DentalPro');
  const todayLabel = new Date().toLocaleDateString('es-PE', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  const initials = user
    ? `${user.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}`.toUpperCase()
    : 'U';
  const displayName = user?.full_name || user?.clinic_name || 'Usuario';

  const sidebarContent = (isMini: boolean) => (
    <>
      {/* Marca */}
      <div className={`flex items-center h-16 border-b border-slate-100 ${isMini ? 'justify-center px-2' : 'gap-3 px-5'}`}>
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 15 }}
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-dental-50 to-dental-100 border border-dental-100 flex items-center justify-center shrink-0 shadow-sm shadow-dental-100"
        >
          <img src="/images/logo-muelita.svg" alt="" className="w-6 h-6" />
        </motion.div>
        {!isMini && (
          <motion.div
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 }}
            className="min-w-0"
          >
            <p className="font-extrabold text-slate-900 text-[15px] tracking-tight leading-none">DentalPro</p>
            <p className="text-[10px] font-bold text-dental-500 uppercase tracking-[0.14em] mt-1">Gestión dental</p>
          </motion.div>
        )}
      </div>

      {/* Navegación */}
      <nav className={`flex-1 overflow-y-auto py-4 ${isMini ? 'px-2' : 'px-3'}`}>
        {navSections.map((section, si) => (
          <div key={si} className={si > 0 ? 'mt-6' : ''}>
            {section.title && !isMini && (
              <p className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.12em]">
                {section.title}
              </p>
            )}
            {section.title && isMini && <div className="mx-1.5 mb-2 border-t border-slate-100" />}
            <div className="space-y-1">
              {section.items.map((item, ii) => {
                const Icon = item.icon;
                const isActive = isItemActive(item.path);
                return (
                  <motion.button
                    key={item.path}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 * (si * 3 + ii) }}
                    onClick={() => { navigate(item.path); setMobileOpen(false); }}
                    title={isMini ? item.label : undefined}
                    className={`relative w-full flex items-center rounded-xl transition-all duration-150 text-[13.5px] ${
                      isMini ? 'justify-center py-2.5' : 'gap-3 px-3 py-2.5'
                    } ${
                      isActive
                        ? 'text-dental-700 font-bold'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={isMini ? 'nav-active-mini' : 'nav-active'}
                        transition={{ type: 'spring', damping: 24, stiffness: 300 }}
                        className="absolute inset-0 rounded-xl bg-dental-50 border border-dental-100/70"
                      />
                    )}
                    <span className="relative z-10 shrink-0">
                      <Icon size={18} className={isActive ? 'text-dental-600' : 'text-slate-400'} />
                    </span>
                    {!isMini && <span className="relative z-10 truncate">{item.label}</span>}
                    {isActive && !isMini && (
                      <span className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-dental-500" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Pie: configuración + sesión */}
      <div className={`border-t border-slate-100 py-3 ${isMini ? 'px-2' : 'px-3'}`}>
        <button
          onClick={() => { navigate('/settings'); setMobileOpen(false); }}
          title={isMini ? 'Configuración' : undefined}
          className={`relative w-full flex items-center rounded-xl transition-all duration-150 text-[13.5px] ${
            isMini ? 'justify-center py-2.5' : 'gap-3 px-3 py-2.5'
          } ${
            isItemActive('/settings')
              ? 'bg-dental-50 text-dental-700 font-bold border border-dental-100/70'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900 font-semibold'
          }`}
        >
          <Settings size={18} className={isItemActive('/settings') ? 'text-dental-600' : 'text-slate-400'} />
          {!isMini && <span>Configuración</span>}
        </button>
        <button
          onClick={handleSignOut}
          title={isMini ? 'Cerrar sesión' : undefined}
          className={`w-full flex items-center rounded-xl hover:bg-red-50 transition-all duration-150 text-slate-500 hover:text-red-600 text-[13.5px] font-semibold mt-1 ${
            isMini ? 'justify-center py-2.5' : 'gap-3 px-3 py-2.5'
          }`}
        >
          <LogOut size={18} className="text-slate-400" />
          {!isMini && <span>Cerrar sesión</span>}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-slate-50 font-figtree">
      {/* Sidebar escritorio */}
      <aside
        className={`hidden md:flex flex-col h-screen bg-white border-r border-slate-100 transition-[width] duration-200 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {sidebarContent(collapsed)}
      </aside>

      {/* Sidebar móvil */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed md:hidden w-64 h-screen bg-white border-r border-slate-100 flex flex-col z-40"
          >
            {sidebarContent(false)}
            <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-3 p-1.5 hover:bg-slate-100 rounded-lg text-slate-500">
              <X size={18} />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Barra superior */}
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 h-16 px-4 md:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => { window.innerWidth < 768 ? setMobileOpen(true) : setCollapsed(!collapsed); }}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-slate-500"
              aria-label="Alternar menú"
            >
              <Menu size={18} />
            </button>
            <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />
            <AnimatePresence mode="wait">
              <motion.h2
                key={currentPage}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="text-[15px] font-bold text-slate-900 tracking-tight truncate"
              >
                {currentPage}
              </motion.h2>
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-400 capitalize hidden lg:block">{todayLabel}</span>
            <Popover>
              <PopoverTrigger asChild>
                <button className="flex items-center gap-2.5 pl-1.5 pr-2 py-1.5 rounded-xl hover:bg-slate-100 transition-colors">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-dental-500 to-dental-700 text-white flex items-center justify-center font-bold text-xs shadow-sm shadow-dental-200">
                    {initials}
                  </span>
                  <span className="text-[13.5px] font-bold text-slate-700 hidden sm:block">{displayName}</span>
                  <ChevronDown size={14} className="text-slate-400" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-56 p-1.5 rounded-xl shadow-xl shadow-slate-200/60 border-slate-100" align="end">
                <div className="px-3 py-2.5 border-b border-slate-100 mb-1">
                  <p className="text-sm font-bold text-slate-900 truncate">{displayName}</p>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{user?.email}</p>
                </div>
                <button onClick={() => navigate('/profile')} className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 rounded-lg transition-colors">
                  <User size={15} className="text-slate-400" /> Mi perfil
                </button>
                <button onClick={handleSignOut} className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <LogOut size={15} /> Cerrar sesión
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="p-4 md:p-6 max-w-[1280px] mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Overlay móvil */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)} className="fixed inset-0 bg-black/40 z-30 md:hidden" />
        )}
      </AnimatePresence>
    </div>
  );
}

export default Layout;
