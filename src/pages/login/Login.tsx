import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Eye, EyeOff, Loader2, AlertCircle, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "../../context/AuthContext";

const fadeUp = (delay = 0) => ({
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const, delay },
  },
});

const taglineWords = [
  "inteligentes",
  "eficientes",
  "confiables",
  "certeras",
  "seguras",
];

export default function Login() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<any>();

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [wordIndex, setWordIndex] = useState(0);

  const navigate = useNavigate();
  const { signIn, error: authError } = useAuth();

  useEffect(() => {
    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % taglineWords.length);
    }, 3200);
    return () => clearInterval(interval);
  }, []);

  const onSubmit = async (data: any) => {
    setIsLoading(true);
    try {
      await signIn(data.email, data.password);
      setIsExiting(true);
    } catch (err) {
      // Error manejado en auth context, authError se actualizará
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-center lg:justify-end bg-slate-900 font-figtree">
      {/* Background image */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url('/images/dentistafondo.jpg')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
          filter: "brightness(0.5)",
        }}
      />

      {/* Overlay oscuro mobile */}
      <div className="absolute inset-0 bg-black/40 lg:hidden z-2" />

      {/* Panel blanco derecho — solo desktop */}
      <div className="hidden lg:block absolute right-0 inset-y-0 w-[42%] bg-white shadow-2xl" />

      {/* Logo desktop */}
      <motion.div
        className="absolute top-8 left-8 z-10 hidden lg:flex items-center gap-3"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const }}
      >
        <div className="w-12 h-12 overflow-hidden rounded-xl shadow-lg border border-slate-100 bg-white">
          <img src="/images/logo-muelita.svg" alt="Logo" className="w-full h-full object-contain" />
        </div>
        <span className="text-2xl font-bold text-white tracking-tight">DentalPro</span>
      </motion.div>

      {/* Tagline desktop */}
      <div className="absolute bottom-12 left-12 z-10 max-w-xl hidden lg:block">
        <motion.p
          className="text-[3.2rem] font-bold leading-tight"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const, delay: 0.4 }}
        >
          <span className="text-white">Soluciones </span>
          <AnimatePresence mode="wait">
            <motion.span
              key={wordIndex}
              className="text-dental-400 inline-block"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] as const }}
            >
              {taglineWords[wordIndex]}
            </motion.span>
          </AnimatePresence>
        </motion.p>
        <motion.p
          className="text-[3.2rem] font-bold leading-tight"
          initial={{ opacity: 0, x: -40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const, delay: 0.75 }}
        >
          <span className="text-white">para la </span>
          <motion.span
            className="text-white inline-block"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] as const, delay: 0.95 }}
          >
            odontología.
          </motion.span>
        </motion.p>
      </div>

      {/* Form container */}
      <div className="relative z-10 w-full lg:w-[42%] flex flex-col items-center justify-center px-4 py-8 lg:px-14 lg:py-12">

        {/* Logo desktop */}
        <motion.div
          className="hidden lg:flex items-center gap-3 mb-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] as const, delay: 0.2 }}
        >
          <div className="w-14 h-14 overflow-hidden rounded-[20px] shadow-2xl border border-white/50 bg-white p-0.5">
            <img src="/images/logo-muelita.svg" alt="Logo" className="w-full h-full object-contain rounded-[18px]" />
          </div>
          <div className="flex flex-col">
            <span className="text-3xl font-black text-slate-900 tracking-tighter leading-none">DentalPro</span>
            <span className="text-[10px] font-black text-dental-600 uppercase tracking-widest mt-1">Premium Software</span>
          </div>
        </motion.div>

        {/* Logo mobile */}
        <motion.div
          className="flex lg:hidden items-center gap-2 mb-8"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] as const }}
        >
          <div className="w-10 h-10 overflow-hidden rounded-lg shadow-lg border border-slate-100 bg-white">
            <img src="/images/logo-muelita.svg" alt="Logo" className="w-full h-full object-contain" />
          </div>
          <span className="text-2xl font-bold text-white tracking-tight">DentalPro</span>
        </motion.div>

        {/* Card */}
        <div className="w-full max-w-sm bg-white/10 backdrop-blur-xl border border-white/20 lg:bg-transparent lg:backdrop-blur-none lg:border-0 rounded-2xl lg:rounded-none shadow-2xl lg:shadow-none p-8 lg:p-0">
          <motion.div variants={fadeUp(0)} initial="hidden" animate="visible">
            <h2 className="text-3xl lg:text-4xl font-bold text-white lg:text-slate-900 mb-1 text-center">
              Bienvenido
            </h2>
          </motion.div>

          <motion.p
            variants={fadeUp(0.1)}
            initial="hidden"
            animate="visible"
            className="text-white/70 lg:text-slate-500 mb-8 text-sm text-center font-medium"
          >
            Ingresa tus credenciales para acceder al sistema
          </motion.p>

          {authError && (
            <motion.div variants={fadeUp(0.15)} initial="hidden" animate="visible" className="mb-6 p-3 bg-red-500/10 lg:bg-red-50 border border-red-500/20 lg:border-red-200 rounded-lg flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-400 lg:text-red-600 flex-shrink-0" />
              <p className="text-sm text-red-300 lg:text-red-700">{authError}</p>
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <motion.div variants={fadeUp(0.2)} initial="hidden" animate="visible" className="space-y-2">
              <label className="block text-sm font-semibold text-white lg:text-slate-700">Correo</label>
              <input
                type="email"
                {...register("email", { required: "El correo es requerido" })}
                placeholder="doctor@clinica.com"
                className={`w-full h-12 px-4 bg-white/10 lg:bg-white border rounded-lg text-sm text-white lg:text-slate-900 placeholder-white/40 lg:placeholder-slate-400 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-dental-500 focus:border-dental-500 ${errors.email ? "border-red-400" : "border-white/30 lg:border-slate-300"}`}
                disabled={isLoading}
              />
              {errors.email && (
                <div className="flex items-center gap-1 text-xs text-red-400 mt-1"><AlertCircle className="h-3 w-3" /><span>{(errors.email as any).message}</span></div>
              )}
            </motion.div>

            <motion.div variants={fadeUp(0.3)} initial="hidden" animate="visible" className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="block text-sm font-semibold text-white lg:text-slate-700">Contraseña</label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", { required: "La contraseña es requerida", minLength: { value: 6, message: "Mínimo 6 caracteres" } })}
                  placeholder="••••••••"
                  className={`w-full h-12 px-4 pr-12 bg-white/10 lg:bg-white border rounded-lg text-sm text-white lg:text-slate-900 placeholder-white/40 lg:placeholder-slate-400 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-dental-500 focus:border-dental-500 ${errors.password ? "border-red-400" : "border-white/30 lg:border-slate-300"}`}
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 lg:text-slate-400 hover:text-dental-500 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && (
                <div className="flex items-center gap-1 text-xs text-red-400 mt-1"><AlertCircle className="h-3 w-3" /><span>{(errors.password as any).message}</span></div>
              )}
            </motion.div>

            <motion.div variants={fadeUp(0.4)} initial="hidden" animate="visible" className="pt-2">
              <button
                type="submit"
                className="w-full h-12 bg-dental-600 hover:bg-dental-500 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-lg font-bold text-base transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-dental-600/20"
                disabled={isLoading}
              >
                {isLoading ? (
                  <><Loader2 className="h-5 w-5 animate-spin" /> Procesando...</>
                ) : (
                  <>Iniciar Sesión <ArrowRight className="h-5 w-5" /></>
                )}
              </button>
            </motion.div>

            <motion.p
              variants={fadeUp(0.5)}
              initial="hidden"
              animate="visible"
              className="text-center mt-4 text-xs font-medium text-white/60 lg:text-slate-400"
            >
              Acceso solo por invitación. Si necesitas una cuenta,
              contacta al administrador del sistema.
            </motion.p>
          </form>
        </div>
      </div>

      {isExiting && (
        <motion.div
          className="absolute inset-0 z-50 bg-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          onAnimationComplete={() => navigate("/", { replace: true })}
        />
      )}
    </div>
  );
}

