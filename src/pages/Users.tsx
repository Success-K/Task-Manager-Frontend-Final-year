import { useState, useMemo } from "react";
import { Plus, Search, Edit2, Mail, X, Trash2, CheckSquare, Square, Building2, Pencil } from "lucide-react";
import { useAppStore, isAdmin, isManager, getAllowedRolesToCreate, getAllowedWorkspaces, canDeleteUser } from "@/store/useAppStore";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import type { User, UserRole } from "@/types";

const Users = () => {
  const { users, addUser, updateUser, deleteUser, globalSearch, currentUser, workspaces, addWorkspace, editWorkspace, deleteWorkspace } = useAppStore();
  const WORKSPACE_OPTIONS = workspaces.filter(w => w.name !== "All");
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const effectiveSearch = globalSearch || search;
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [newUser, setNewUser] = useState({ firstName: "", lastName: "", email: "", role: "Employee" as UserRole, title: "", departmentId: "" });
  const [editForm, setEditForm] = useState({ firstName: "", lastName: "", email: "", role: "Employee" as UserRole, title: "", departmentId: "", isActive: true });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<{ type: "single" | "mass" | "department"; userId?: string; userName?: string; deptName?: string } | null>(null);

  // Department management state (admin only)
  const [newDeptName, setNewDeptName] = useState("");
  const [editingDept, setEditingDept] = useState<string | null>(null);
  const [editDeptName, setEditDeptName] = useState("");

  const allowedRoles = getAllowedRolesToCreate(currentUser);
  const allowedWorkspaces = getAllowedWorkspaces(currentUser);

  // Manager can only see users in their department
  const visibleUsers = useMemo(() => {
    console.log("Users....",users);
    if (isAdmin(currentUser)) return users;
    if (isManager(currentUser)) return users
    // if (isManager(currentUser)) return users.filter(u => u.departmentId === currentUser.departmentId);
    return [];
  }, [users, currentUser]);

  const filtered = useMemo(() =>
    visibleUsers.filter(u => {
      const q = effectiveSearch.toLowerCase();
      return effectiveSearch === "" ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.departmentId || "").toLowerCase().includes(q);
    }), [visibleUsers, effectiveSearch]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === "single" && confirmDelete.userId) {
      deleteUser(confirmDelete.userId);
      toast({ title: "User Deleted", description: `${confirmDelete.userName} has been removed.` });
    } else if (confirmDelete.type === "mass") {
      const count = selectedIds.size;
      selectedIds.forEach(id => deleteUser(id));
      toast({ title: "Users Deleted", description: `${count} user(s) have been removed.` });
      setSelectedIds(new Set());
    } else if (confirmDelete.type === "department" && confirmDelete.deptName) {
      deleteWorkspace(confirmDelete.deptName);
      toast({ title: "Department Deleted", description: `"${confirmDelete.deptName}" has been removed.` });
    }
    setConfirmDelete(null);
  };

  const handleAddDept = () => {
    const trimmed = newDeptName.trim();
    if (!trimmed) return;
    console.log("Workspaces:", workspaces);
    if (workspaces.filter(w => w.name !== "All").some(dept => dept.name.toLowerCase() === trimmed.toLowerCase())) {
      toast({ title: "Error", description: "Department already exists.", variant: "destructive" });
      return;
    }
    addWorkspace(trimmed);
    toast({ title: "Department Added", description: `"${trimmed}" has been created.` });
    setNewDeptName(newDeptName);
  };

  const handleEditDept = (oldName: string) => {
    const trimmed = editDeptName.trim();
    if (!trimmed || trimmed === oldName) { setEditingDept(null); return; }
    if (workspaces.some(dept => dept.name === trimmed)) {
      toast({ title: "Error", description: "Department name already exists.", variant: "destructive" });
      return;
    }
    editWorkspace(oldName, trimmed);
    toast({ title: "Department Updated", description: `"${oldName}" renamed to "${trimmed}".` });
    setEditingDept(null);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    // Manager: force their own workspace
    console.log("Adding user with data:", newUser);
    // const departmentId = isManager(currentUser) ? (currentUser.departmentId || "") : newUser.departmentId;
    try {
      addUser({ ...newUser,  isActive: true });
      const username = `${newUser.firstName} ${newUser.lastName}`;
      toast({
        title: "User Created",
        description: `${username} has been added. Login credentials: ${newUser.email} / password: useremail-firstName`,
      });
      setNewUser({ firstName: "", lastName: "", email: "", role: "Employee", title: "", departmentId: "" });
      
      setIsAddOpen(false);
    } catch (err) {
      toast({ title: "Error", description: "An error occurred while adding the user.", variant: "destructive" });
    }
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setEditForm({ firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role, title: user.title || "", departmentId: user.departmentId || "", isActive: user.isActive });
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      updateUser(editingUser.userId, editForm);
      toast({ title: "User Updated", description: `${editForm.firstName} ${editForm.lastName}'s profile has been updated.` });
      setEditingUser(null);
    } catch {
      toast({ title: "Error", description: "An error occurred while updating the user.", variant: "destructive" });
    }
  };

  const selectableIds = filtered.filter(u => u.userId !== currentUser.userId).map(u => u.userId);

  const roleBadge = (role: UserRole) => {
    const styles: Record<UserRole, string> = {
      Admin: "bg-red-100 text-red-700",
      Manager: "bg-amber-100 text-amber-700",
      Employee: "bg-blue-100 text-blue-700",
    };
    const icons: Record<UserRole, string> = { Admin: "🛡️", Manager: "👑", Employee: "👤" };
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${styles[role]}`}>
        {icons[role]} {role}
      </span>
    );
  };

  return (
    <div className="flex flex-col min-h-full">
      <div className="px-6 pt-6 pb-4">
        <PageHeader
          title="User Management"
          subtitle={isManager(currentUser) ? `Managing ${currentUser.departmentId} department` : "Manage team members and their roles"}
          actions={
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl primary-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all shadow-md"
            >
              <Plus className="w-4 h-4" />
              Add User
            </button>
          }
        />
      </div>

      <div className="px-6 flex-1">
        {/* Search + mass delete */}
        <div className="flex items-center gap-2 mb-5 max-w-lg">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={effectiveSearch}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search users..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-border bg-card text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            />
          </div>
          {canDeleteUser(currentUser) && selectedIds.size > 0 && (
            <button
              onClick={() => setConfirmDelete({ type: "mass" })}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive text-sm font-medium hover:bg-destructive/20 transition-all"
            >
              <Trash2 className="w-4 h-4" />
              Delete ({selectedIds.size})
            </button>
          )}
        </div>

        {/* Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden mb-6">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                {canDeleteUser(currentUser) && <th className="w-10 px-4 py-3" />}
                {["USER", "ROLE", "TITLE", "DEPARTMENT", "STATUS", "JOINED DATE", "ACTION"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((user, i) => (
                <tr key={user.userId} className={`hover:bg-secondary/40 transition-colors ${i !== filtered.length - 1 ? "border-b border-border" : ""}`}>
                  {canDeleteUser(currentUser) && (
                    <td className="px-4 py-4">
                      {user.userId !== currentUser.userId && (
                        <button onClick={() => toggleSelect(user.userId)} className="text-muted-foreground hover:text-primary transition-colors">
                          {selectedIds.has(user.userId) ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4" />}
                        </button>
                      )}
                    </td>
                  )}
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <UserAvatar user={user} size="md" />
                      <div>
                        <p className="text-sm font-semibold text-foreground">{user.firstName} {user.lastName}</p>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                          <Mail className="w-3 h-3" />
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4">{roleBadge(user.role)}</td>
                  <td className="px-4 py-4 text-sm text-foreground">{user.title || "—"}</td>
                  <td className="px-4 py-4 text-sm text-foreground">{user.department?.name || "—"}</td>
                  <td className="px-4 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      user.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                    }`}>
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-muted-foreground">
                    {format(new Date(user.createdAt), "MMM d, yyyy")}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(user)} className="text-sm font-semibold text-primary hover:opacity-80 transition-opacity flex items-center gap-1">
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                      {canDeleteUser(currentUser) && user.userId !== currentUser.userId && (
                        <button
                          onClick={() => setConfirmDelete({ type: "single", userId: user.userId, userName: `${user.firstName} ${user.lastName}` })}
                          className="text-sm font-semibold text-destructive hover:opacity-80 transition-opacity flex items-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Department Management - Admin Only */}
        {isAdmin(currentUser) && (
          <div className="bg-card rounded-xl border border-border p-5 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-foreground">Department Management</h3>
            </div>

            {/* Add Department */}
            <div className="flex items-center gap-2 mb-4">
              <input
                value={newDeptName}
                onChange={e => setNewDeptName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddDept()}
                placeholder="New department name..."
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                onClick={handleAddDept}
                disabled={!newDeptName.trim()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg primary-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all disabled:opacity-50"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>

            {/* Department List */}
            <div className="space-y-2">
              {WORKSPACE_OPTIONS.map(dept => (
                <div key={dept.departmentId} className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-secondary/30 border border-border/50">
                  {editingDept === dept.departmentId ? (
                    <>
                      <input
                        value={editDeptName}
                        onChange={e => setEditDeptName(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") handleEditDept(dept.departmentId); if (e.key === "Escape") setEditingDept(null); }}
                        autoFocus
                        className="flex-1 px-2 py-1 rounded border border-primary/40 bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                      />
                      <button onClick={() => handleEditDept(dept.departmentId)} className="text-xs font-semibold text-primary hover:opacity-80">Save</button>
                      <button onClick={() => setEditingDept(null)} className="text-xs font-semibold text-muted-foreground hover:opacity-80">Cancel</button>
                    </>
                  ) : (
                    <>
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      <span className="flex-1 text-sm font-medium text-foreground">{dept.name}</span>
                      <span className="text-xs text-muted-foreground mr-2">
                        {users.filter(u => u.departmentId === dept.departmentId).length} user(s)
                      </span>
                      <button
                        onClick={() => { setEditingDept(dept.departmentId); setEditDeptName(dept.name); }}
                        className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-primary transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setConfirmDelete({ type: "department", deptName: dept.name })}
                        className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Confirm Delete Dialog */}
      <Dialog open={!!confirmDelete} onOpenChange={open => !open && setConfirmDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
             <DialogDescription>
              {confirmDelete?.type === "mass"
                ? `Are you sure you want to delete ${selectedIds.size} selected user(s)? This action cannot be undone.`
                : confirmDelete?.type === "department"
                ? `Are you sure you want to delete the "${confirmDelete?.deptName}" department? This action cannot be undone.`
                : `Are you sure you want to delete "${confirmDelete?.userName}"? This action cannot be undone.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <button
              onClick={() => setConfirmDelete(null)}
              className="flex-1 py-2.5 rounded-xl border border-border bg-secondary text-foreground font-medium text-sm hover:bg-muted transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmDelete}
              className="flex-1 py-2.5 rounded-xl bg-destructive text-destructive-foreground font-semibold text-sm hover:opacity-90 transition-all"
            >
              Delete
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add User Modal */}
      {isAddOpen && (
        <>
          <div className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-40" onClick={() => setIsAddOpen(false)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-foreground">Add New User</h2>
                <button onClick={() => setIsAddOpen(false)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleAdd} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">First Name</label>
                    <input value={newUser.firstName} onChange={e => setNewUser(p => ({ ...p, firstName: e.target.value }))} required placeholder="First name" className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Last Name</label>
                    <input value={newUser.lastName} onChange={e => setNewUser(p => ({ ...p, lastName: e.target.value }))} required placeholder="Last name" className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Email</label>
                  <input type="email" value={newUser.email} onChange={e => setNewUser(p => ({ ...p, email: e.target.value }))} required placeholder="email@taskmanager.com" className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Role</label>
                    <select value={newUser.role} onChange={e => setNewUser(p => ({ ...p, role: e.target.value as UserRole }))} className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                      {allowedRoles.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Department</label>
                    {/* {isManager(currentUser) ? (
                      <input value={currentUser.departmentId || ""} disabled className="w-full px-3 py-2 rounded-lg border border-border bg-muted text-sm text-muted-foreground" />
                    ) : ( */}
                      <select value={newUser.departmentId} onChange={e => setNewUser(p => ({ ...p, departmentId: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                        <option value="">Select dept...</option>
                        {WORKSPACE_OPTIONS.map(ws => (
                          <option key={ws.departmentId} value={ws.departmentId}>{ws.name}</option>
                        ))}
                      </select>
                    {/* )} */}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Title</label>
                  <input value={newUser.title} onChange={e => setNewUser(p => ({ ...p, title: e.target.value }))} placeholder="Frontend Developer" className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setIsAddOpen(false)} className="flex-1 py-2.5 rounded-xl border border-border bg-secondary text-foreground font-medium text-sm hover:bg-muted transition-colors">Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl primary-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all">Add User</button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <>
          <div className="fixed inset-0 bg-foreground/30 backdrop-blur-sm z-40" onClick={() => setEditingUser(null)} />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scale-in">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-foreground">Edit User</h2>
                <button onClick={() => setEditingUser(null)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground"><X className="w-4 h-4" /></button>
              </div>
              <form onSubmit={handleEdit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">First Name</label>
                    <input value={editForm.firstName} onChange={e => setEditForm(p => ({ ...p, firstName: e.target.value }))} required className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Last Name</label>
                    <input value={editForm.lastName} onChange={e => setEditForm(p => ({ ...p, lastName: e.target.value }))} required className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Email</label>
                  <input type="email" value={editForm.email} onChange={e => setEditForm(p => ({ ...p, email: e.target.value }))} required className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Role</label>
                    <select value={editForm.role} onChange={e => setEditForm(p => ({ ...p, role: e.target.value as UserRole }))} className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                      {allowedRoles.map(r => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Status</label>
                    <select value={editForm.isActive ? "active" : "inactive"} onChange={e => setEditForm(p => ({ ...p, isActive: e.target.value === "active" }))} className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Department</label>
                    {isManager(currentUser) ? (
                      <input value={editForm.departmentId} disabled className="w-full px-3 py-2 rounded-lg border border-border bg-muted text-sm text-muted-foreground" />
                    ) : (
                      <select value={editForm.departmentId} onChange={e => setEditForm(p => ({ ...p, departmentId: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40">
                        <option value="">Select dept...</option>
                        {WORKSPACE_OPTIONS.map(ws => (
                          <option key={ws.departmentId} value={ws.departmentId}>{ws.name}</option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1 block">Title</label>
                    <input value={editForm.title} onChange={e => setEditForm(p => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-border bg-secondary/50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40" />
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setEditingUser(null)} className="flex-1 py-2.5 rounded-xl border border-border bg-secondary text-foreground font-medium text-sm hover:bg-muted transition-colors">Cancel</button>
                  <button type="submit" className="flex-1 py-2.5 rounded-xl primary-gradient text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all">Save Changes</button>
                </div>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Users;
