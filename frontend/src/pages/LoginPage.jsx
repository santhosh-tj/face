import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { LoginForm } from "../components/auth/LoginForm";
import { LoginScene3D } from "../components/login/LoginScene3D";
import { motion } from "framer-motion";

export function LoginPage() {
  const { user, loading } = useAuth();
  const [is3DComplete, setIs3DComplete] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (user) {
    const path =
      user.role === "admin"
        ? "/admin"
        : user.role === "faculty"
        ? "/faculty"
        : "/student";
    return <Navigate to={path} replace />;
  }

  return (
    <div className="min-h-screen w-full flex bg-gray-900 text-white overflow-hidden">
      
      {/* Left Side - 3D Animation Scene (Hidden on mobile) */}
      <div className="hidden lg:block w-1/2 relative bg-black">
        <LoginScene3D onAnimationComplete={() => setIs3DComplete(true)} />
        
        {/* Overlay Text/Branding on 3D side */}
        <div className="absolute top-8 left-8 z-10">
            {/* <h1 className="text-2xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-600">
                F.R.A.S.
            </h1> */}
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-4 relative z-10">
        {/* Mobile Background (if needed) */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black lg:hidden" />

        <div className="w-full max-w-md space-y-8 relative z-10">
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
             <h2 className="text-4xl font-extrabold text-white mb-2">Welcome Back</h2>
             <p className="text-gray-400">Secure Access Portal</p>
          </motion.div>

          <motion.div
             initial={{ opacity: 0, x: 50 }}
             animate={{ opacity: 1, x: 0 }}
             transition={{ duration: 0.8, delay: 0.2 }}
             className={`transition-all duration-500 ${is3DComplete ? 'ring-2 ring-cyan-500/50 shadow-[0_0_50px_rgba(6,182,212,0.15)]' : ''} bg-gray-800/50 backdrop-blur-xl p-8 rounded-3xl border border-gray-700`}
          >
             <LoginForm />
          </motion.div>
          
          <div className="text-center text-xs text-gray-500">
            <p>Protected by Advanced Face Recognition</p>
          </div>

        </div>
      </div>

    </div>
  );
}

