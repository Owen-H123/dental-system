import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, AlertCircle, MoveRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

const ease = [0.16, 1, 0.3, 1] as [number, number, number, number];

const taglineWords = ["inteligentes", "eficientes", "confiables", "seguras"];

const floatDots = [
  { cx: "18%", cy: "22%", r: 180, delay: 0 },
  { cx: "82%", cy: "70%", r: 220, delay: 1.2 },
  { cx: "60%", cy: "15%", r: 120, delay: 2.4 },
];

export default function Login() {
  const { register, handleSubmit, formState: { errors } } = useForm<{ email: string; password: string }>();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);
  const navigate = useNavigate();
  const { signIn, error: authError } = useAuth();

  useEffect(() => {
    const t = setInterval(() => setWordIndex(i => (i + 1) % taglineWords.length), 3000);
    return () => clearInterval(t);
  }, []);

  const onSubmit = async (data: { email: string; password: string }) => {
    setIsLoading(true);
    try {
      await signIn(data.email, data.password);
      setIsExiting(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex overflow-hidden font-figtree">

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex flex-col justify-between w-[52%] relative overflow-hidden bg-slate-900">

        {/* Fondo foto */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "url('/images/dentistafondo.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        {/* Gradiente encima */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-dental-900/70" />

        {/* Círculos decorativos animados */}
        {floatDots.map((d, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-dental-400/10 blur-3xl pointer-events-none"
            style={{ left: d.cx, top: d.cy, width: d.r * 2, height: d.r * 2, translateX: "-50%", translateY: "-50%" }}
            animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
            transition={{ duration: 6 + i * 1.5, repeat: Infinity, delay: d.delay, ease: "easeInOut" }}
          />
        ))}

        {/* Logo top-left */}
        <motion.div
          className="relative z-10 flex items-center gap-3 p-10"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease, delay: 0.1 }}
        >
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-white shadow-lg border border-white/20 p-0.5">
            <img src="/images/logo-muelita.svg" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <span className="text-2xl font-black text-white tracking-tight">DentalPro</span>
        </motion.div>

        {/* Tagline bottom */}
        <div className="relative z-10 p-10 pb-14 space-y-2">
          <motion.p
            className="text-[2.6rem] font-black leading-tight text-white"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease, delay: 0.35 }}
          >
            Soluciones{" "}
            <AnimatePresence mode="wait">
              <motion.span
                key={wordIndex}
                className="text-dental-400 inline-block"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.38, ease }}
              >
                {taglineWords[wordIndex]}
              </motion.span>
            </AnimatePresence>
            <br />
            para la odontología.
          </motion.p>
          <motion.p
            className="text-slate-400 text-sm font-medium"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, ease, delay: 0.7 }}
          >
            Gestiona citas, pacientes y tratamientos desde un solo lugar.
          </motion.p>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="relative flex-1 flex flex-col items-center justify-center bg-white px-6 py-12 lg:px-16">

        {/* Fondo mobile */}
        <div
          className="absolute inset-0 lg:hidden"
          style={{
            backgroundImage: "url('/images/dentistafondo.jpg')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="absolute inset-0 bg-slate-900/65 lg:hidden" />

        {/* Card */}
        <motion.div
          className="relative z-10 w-full max-w-[380px]"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease, delay: 0.15 }}
        >
          {/* Logo mobile */}
          <div className="flex lg:hidden items-center gap-2 justify-center mb-8">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow border border-white/20 p-0.5">
              <img src="/images/logo-muelita.svg" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-xl font-black text-white">DentalPro</span>
          </div>

          {/* Logo desktop */}
          <motion.div
            className="hidden lg:flex items-center gap-3 mb-10"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease, delay: 0.25 }}
          >
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-white shadow border border-slate-200 p-1">
              <img src="/images/logo-muelita.svg" alt="Logo" className="w-full h-full object-contain" />
            </div>
            <div>
              <p className="text-2xl font-black text-slate-900 tracking-tighter leading-none">DentalPro</p>
              <p className="text-[10px] font-bold text-dental-600 uppercase tracking-widest mt-0.5">Sistema Dental</p>
            </div>
          </motion.div>

          {/* Heading */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease, delay: 0.3 }}
          >
            <h1 className="text-3xl lg:text-4xl font-black text-white lg:text-slate-900 tracking-tight">
              Bienvenido
            </h1>
            <p className="text-sm text-white/60 lg:text-slate-400 mt-1 font-medium">
              Ingresa tus credenciales para continuar
            </p>
          </motion.div>

          {/* Error */}
          <AnimatePresence>
            {authError && (
              <motion.div
                initial={{ opacity: 0, y: -8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-5 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5"
              >
                <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
                <p className="text-sm text-red-600 font-medium">{authError}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">

            {/* Email */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease, delay: 0.38 }}
              className="space-y-1.5"
            >
              <label className="text-sm font-semibold text-white lg:text-slate-700">
                Correo electrónico
              </label>
              <input
                type="email"
                {...register("email", { required: "El correo es requerido" })}
                placeholder="doctor@clinica.com"
                disabled={isLoading}
                className={`w-full h-12 px-4 rounded-xl border text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-dental-500/40 focus:border-dental-500 bg-white/10 lg:bg-white text-white lg:text-slate-900 placeholder-white/40 lg:placeholder-slate-400 ${errors.email ? "border-red-400" : "border-white/25 lg:border-slate-200"}`}
              />
              {errors.email && (
                <p className="flex items-center gap-1 text-xs text-red-400 font-medium">
                  <AlertCircle className="h-3 w-3" />{errors.email.message}
                </p>
              )}
            </motion.div>

            {/* Password */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease, delay: 0.46 }}
              className="space-y-1.5"
            >
              <label className="text-sm font-semibold text-white lg:text-slate-700">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", { required: "La contraseña es requerida", minLength: { value: 6, message: "Mínimo 6 caracteres" } })}
                  placeholder="••••••••"
                  disabled={isLoading}
                  className={`w-full h-12 px-4 pr-12 rounded-xl border text-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-dental-500/40 focus:border-dental-500 bg-white/10 lg:bg-white text-white lg:text-slate-900 placeholder-white/40 lg:placeholder-slate-400 ${errors.password ? "border-red-400" : "border-white/25 lg:border-slate-200"}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 lg:text-slate-400 hover:text-dental-500 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
              {errors.password && (
                <p className="flex items-center gap-1 text-xs text-red-400 font-medium">
                  <AlertCircle className="h-3 w-3" />{errors.password.message}
                </p>
              )}
            </motion.div>

            {/* Submit */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease, delay: 0.54 }}
              className="pt-1"
            >
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 bg-dental-600 hover:bg-dental-500 active:scale-[0.98] text-white shadow-lg shadow-dental-600/25 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading
                  ? <><Loader2 className="h-4 w-4 animate-spin" />Procesando...</>
                  : <>Iniciar sesión <MoveRight className="h-4 w-4" /></>
                }
              </button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, ease, delay: 0.62 }}
              className="text-center text-xs text-white/50 lg:text-slate-400 font-medium pt-1"
            >
              ¿No tienes acceso? Contacta al administrador del sistema
            </motion.p>
          </form>
        </motion.div>
      </div>

      {/* Transition exit */}
      <AnimatePresence>
        {isExiting && (
          <motion.div
            className="fixed inset-0 z-50 bg-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, ease: "easeInOut" }}
            onAnimationComplete={() => navigate("/", { replace: true })}
          />
        )}
      </AnimatePresence>
    </div>
  );
}