import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAppStore, canAccessUsersPage, canAccessReportsPage } from "@/store/useAppStore";
import { AuthProvider } from "@/hooks/useAuth";
import { AppLayout } from "@/components/layout/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import Users from "./pages/Users";
import Reports from "./pages/Reports";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAppStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleGuard({ children, check }: { children: React.ReactNode; check: (user: any) => boolean }) {
  const { currentUser } = useAppStore();
  if (!check(currentUser)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/**
 * On mount, check if there's a stored token and try to restore session by fetching data.
 * If the token is invalid, the axios interceptor will clear it and redirect to login.
 */
function SessionRestorer() {
  const { isAuthenticated, fetchAllData } = useAppStore();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("taskmanager_token");
    if (token && isAuthenticated) {
      // User is authenticated and has token, fetch fresh data
      fetchAllData().finally(() => setChecked(true));
    } else {
      setChecked(true);
    }
  }, [isAuthenticated]);

  if (!checked && isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return null;
}

function AppRoutes() {
  return (
    <>
      <SessionRestorer />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="users" element={<RoleGuard check={canAccessUsersPage}><Users /></RoleGuard>} />
          <Route path="reports" element={<RoleGuard check={canAccessReportsPage}><Reports /></RoleGuard>} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
