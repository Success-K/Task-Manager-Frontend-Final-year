import { Home, ListChecks, Users, BarChart3, Search, LogOut, Building2, ChevronDown, Shield, Crown, UserCircle, Filter } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAppStore, canAccessUsersPage, canAccessReportsPage } from "@/store/useAppStore";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useAuth } from "@/hooks/useAuth";

const allNavItems = [
  { label: "Home", icon: Home, to: "/", roles: ["Admin", "Manager", "Employee"] },
  { label: "Tasks", icon: ListChecks, to: "/tasks", roles: ["Admin", "Manager", "Employee"] },
  { label: "Users", icon: Users, to: "/users", roles: ["Admin", "Manager"] },
  { label: "Reports", icon: BarChart3, to: "/reports", roles: ["Admin", "Manager"] },
];

const roleIcons: Record<string, typeof Shield> = {
  Admin: Shield,
  Manager: Crown,
  Employee: UserCircle,
};

const roleBadgeColors: Record<string, string> = {
  Admin: "bg-red-500/20 text-red-300",
  Manager: "bg-amber-500/20 text-amber-300",
  Employee: "bg-blue-500/20 text-blue-300",
};

export function Sidebar() {
  const { currentUser, tasks, users, globalSearch, setGlobalSearch, activeWorkspace, workspaces, setActiveWorkspace, activeDepartmentFilter, setActiveDepartmentFilter } = useAppStore();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showWorkspaceMenu, setShowWorkspaceMenu] = useState(false);
  const [displayedWorkspace,setDisplayedWorkspace] = useState(" ")
  const [showDeptMenu, setShowDeptMenu] = useState(false);
  const canFilterByDept = currentUser.role === "Admin" || currentUser.role === "Manager";

  const handleSignOut = () => {
    signOut();
    navigate("/login");
  };
  console.log("Current User*********:", currentUser);

  const navItems = allNavItems.filter(item => item.roles.includes(currentUser.role));

  const getPlaceholder = () => {
    if (location.pathname === "/users") return "Search users...";
    if (location.pathname === "/tasks") return "Search tasks...";
    return "Search...";
  };

  const filteredTasks = activeWorkspace === "All"
    ? tasks
    : tasks.filter(t => t.departmentId === activeWorkspace);

  const filteredUsers = activeWorkspace === "All"
    ? users
    : users.filter(u => u.departmentId === activeWorkspace);

  const getCount = (path: string) => {
    if (path === "/") return filteredTasks.filter(t => t.status !== "Completed" && t.status !== "Done").length;
    if (path === "/tasks") return filteredTasks.length;
    if (path === "/users") return filteredUsers.length;
    return 0;
  };

  const RoleIcon = roleIcons[currentUser.role] || UserCircle;

  return (
    <aside className="w-[240px] min-h-screen sidebar-gradient flex flex-col sidebar-shadow flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
          <Home className="w-5 h-5 text-sidebar-foreground" />
        </div>
        <span className="text-xl font-bold text-sidebar-foreground">TaskManager</span>
      </div>

      {/* Workspace Selector */}
      {/*}
      <div className="px-4 mb-3">
        <div className="relative">
          <button
            onClick={() => setShowWorkspaceMenu(v => !v)}
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/15 text-sidebar-foreground text-sm font-medium hover:bg-white/20 transition-all"
          >
            <Building2 className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-left truncate">{activeWorkspace === "All" ? "All Departments" : activeWorkspace}</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showWorkspaceMenu ? "rotate-180" : ""}`} />
          </button>
          {showWorkspaceMenu && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-card rounded-xl border border-border shadow-xl z-30 overflow-hidden animate-fade-in">
              {workspaces.map(ws => (
                <button
                  key={ws.departmentId}
                  onClick={() => { setActiveWorkspace(ws.name); setShowWorkspaceMenu(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-secondary/60 ${
                    activeWorkspace === ws.name ? "text-primary font-medium bg-primary/5" : "text-foreground"
                  }`}
                >
                  {ws.name === "All" ? "All Departments" : ws.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div> */}

      {/* Department Filter — Admin / Manager only */}
      {canFilterByDept && (
        <div className="px-4 mb-3">
          <div className="relative">
            <button
              onClick={() => setShowDeptMenu(v => !v)}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/15 text-sidebar-foreground text-sm font-medium hover:bg-white/20 transition-all"
            >
              <Filter className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left truncate">
                {activeDepartmentFilter === "All" ? "All Departments" : displayedWorkspace}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDeptMenu ? "rotate-180" : ""}`} />
            </button>
            {showDeptMenu && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-card rounded-xl border border-border shadow-xl z-30 overflow-hidden animate-fade-in">
                <button
                  onClick={() => { setActiveDepartmentFilter("All"); setShowDeptMenu(false); }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-secondary/60 ${
                    activeDepartmentFilter === "All" ? "text-primary font-medium bg-primary/5" : "text-foreground"
                  }`}
                >
                  All Departments
                </button>
                {workspaces.map(ws => (
                  <button
                    key={ws.departmentId}
                    onClick={() => { setActiveDepartmentFilter(ws.departmentId); setDisplayedWorkspace(ws.name); setShowDeptMenu(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-secondary/60 ${
                      activeDepartmentFilter === ws.departmentId ? "text-primary font-medium bg-primary/5" : "text-foreground"
                    }`}
                  >
                    {ws.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="px-4 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-sidebar-foreground/60" />
          <input
            type="text"
            placeholder={getPlaceholder()}
            value={globalSearch}
            onChange={e => setGlobalSearch(e.target.value)}
            className="w-full bg-white/15 text-sidebar-foreground placeholder-sidebar-foreground/60 rounded-xl pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/30 transition-all"
          />
        </div>
        {globalSearch && (
          <p className="text-sidebar-foreground/50 text-xs mt-1.5 px-1">
            {location.pathname === "/users"
              ? "Searching by name, email, dept…"
              : "Searching by title, description, assignee…"}
          </p>
        )}
      </div>

      {/* Nav Items */}
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map(item => {
          const isActive = location.pathname === item.to;
          const count = getCount(item.to);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group ${
                isActive
                  ? "bg-white/25 text-sidebar-foreground font-medium"
                  : "text-sidebar-foreground/80 hover:bg-white/15 hover:text-sidebar-foreground"
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1 text-sm">{item.label}</span>
              {/* {count > 0 && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    isActive
                      ? "bg-white/30 text-sidebar-foreground"
                      : "bg-white/20 text-sidebar-foreground/80"
                  }`}
                >
                  {count}
                </span>
              )} */}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom - User Info */}
      <div className="px-4 py-4 border-t border-white/15 space-y-3">
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground text-sm transition-colors w-full px-2 py-1.5 rounded-lg hover:bg-white/10"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
        <div className="flex items-center gap-3 px-1">
          <UserAvatar user={currentUser} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sidebar-foreground text-sm font-medium truncate">
              {currentUser.firstName} {currentUser.lastName}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`inline-flex items-center text-[8px] gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold ${roleBadgeColors[currentUser.role] || ""}`}>
                <RoleIcon className="w-3 h-3" />
                {currentUser.role}
              </span>
              <span className="text-sidebar-foreground/50 text-[12px] truncate">
                {currentUser.department?.name || "—"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
