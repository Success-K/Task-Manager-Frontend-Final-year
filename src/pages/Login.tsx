import { useState, useEffect } from "react";
import { LayoutDashboard, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";

const Login = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  if (isAuthenticated) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const success = await signIn(email, password);
      if (success) {
        navigate("/");
      } else {
        setError("Invalid credentials");
      }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      setError(err?.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }

    /* --- commented out mock login ---
    // const success = signIn(email, password);
    // if (success) {
    //   navigate("/");
    // } else {
    //   setError("Invalid credentials");
    // }
    */
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, hsl(230, 30%, 94%), hsl(252, 50%, 95%))" }}
    >
      <div className="w-full max-w-sm bg-card rounded-2xl shadow-xl p-8 animate-scale-in">
        {/* Logo */}
        <div className="flex flex-col items-center mb-6">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-lg"
            style={{
              background: "linear-gradient(135deg, hsl(252, 82%, 57%), hsl(217, 91%, 60%))",
            }}
          >
            <LayoutDashboard className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">
            Welcome to TaskManager
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Sign in to manage your tasks
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="pl-10 rounded-xl border-border focus-visible:ring-primary"
                required
                disabled={submitting}
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground mb-1.5 block">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="pl-10 pr-10 rounded-xl border-border focus-visible:ring-primary"
                required
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-destructive text-sm text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl text-white font-semibold text-base hover:opacity-90 active:scale-[0.98] transition-all shadow-md disabled:opacity-70 flex items-center justify-center gap-2"
            style={{
              background: "linear-gradient(135deg, hsl(252, 82%, 57%), hsl(217, 91%, 60%))",
            }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>

        {/* Demo accounts section hidden for cleaner UI
        <div className="mt-5 p-3 bg-secondary/50 rounded-xl">
          <p className="text-xs text-muted-foreground text-center mb-2 font-medium">Demo accounts (any password):</p>
          <div className="space-y-1 text-xs text-muted-foreground">
            <p><span className="font-medium">Admin:</span> admin@taskmanager.com</p>
            <p><span className="font-medium">Manager:</span> sarah.johnson@taskmanager.com</p>
            <p><span className="font-medium">Employee:</span> emily.davis@taskmanager.com</p>
          </div>
        </div>
        */}
      </div>
    </div>
  );
};

export default Login;
