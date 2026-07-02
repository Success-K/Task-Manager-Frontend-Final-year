import { useState, useMemo, useEffect } from "react";
import { FileSpreadsheet, Calendar, ChevronDown } from "lucide-react";
import { useAppStore, isAdmin, isEmployee } from "@/store/useAppStore";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

type Period = "weekly" | "monthly" | "yearly";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const STATUS_COLORS: Record<string, string> = {
  Todo: "#9CA3AF",
  "In Progress": "#A78BFA",
  Review: "#FCD34D",
  Completed: "#6EE7B7",
  Blocked: "#FCA5A5",
  Done: "#34D399",
};

const PRIORITY_COLORS: Record<string, string> = {
  High: "#EF4444",
  Medium: "#F59E0B",
  Low: "#3B82F6",
};

const currentYear = new Date().getFullYear();
const START_YEAR = 2020;
const END_YEAR = currentYear + 5;
const YEAR_OPTIONS = Array.from({ length: END_YEAR - START_YEAR + 1 }, (_, i) => START_YEAR + i);

function getWeeksInMonth(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const weeks: { label: string; start: Date; end: Date }[] = [];
  let weekStart = new Date(firstDay);
  let weekNum = 1;
  while (weekStart <= lastDay) {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const clampedEnd = weekEnd > lastDay ? lastDay : weekEnd;
    weeks.push({
      label: `Week ${weekNum} (${weekStart.getDate()}-${clampedEnd.getDate()})`,
      start: new Date(weekStart),
      end: new Date(clampedEnd.getFullYear(), clampedEnd.getMonth(), clampedEnd.getDate(), 23, 59, 59),
    });
    weekStart = new Date(clampedEnd);
    weekStart.setDate(weekStart.getDate() + 1);
    weekNum++;
  }
  return weeks;
}

const Reports = () => {
  const { tasks, users, currentUser, activeWorkspace } = useAppStore();
  const [period, setPeriod] = useState<Period>("yearly");

  // Date selectors
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedWeek, setSelectedWeek] = useState(0);

  const weeks = useMemo(() => getWeeksInMonth(selectedYear, selectedMonth), [selectedYear, selectedMonth]);
  
 
  // Filter tasks by workspace scope
  const scopedTasks = useMemo(() => {
    console.log("period tasks............",tasks)
    const filtered = tasks;    // if (activeWorkspace !== "All") {
    //   filtered = filtered.filter(t => t.departmentId === activeWorkspace);
    // } else if (!isAdmin(currentUser)) {
    //   filtered = filtered.filter(t => t.departmentId === currentUser.departmentId);
    // }
    return filtered;
  }, [tasks]);
  console.log("period tasks...",scopedTasks)


  // Auto-jump selected year to the most recent year that has tasks if current selection is empty
  useMemo(() => {
    if (scopedTasks.length === 0) return;
    const years = Array.from(new Set(scopedTasks.map(t => new Date(t.createdAt).getFullYear()))).sort((a, b) => b - a);
    if (years.length && !years.includes(selectedYear)) {
      setSelectedYear(years[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedTasks.length]);

  // Filter by period with precise date selection
  const periodTasks = useMemo(() => {
    return scopedTasks.filter(t => {
      const created = new Date(t.createdAt);

      if (period === "yearly") {
        return created.getFullYear() === selectedYear;
      }

      if (period === "monthly") {
        return created.getFullYear() === selectedYear && created.getMonth() === selectedMonth;
      }

      if (period === "weekly") {
        const week = weeks[selectedWeek];
        if (!week) return false;
        return created >= week.start && created <= week.end;
      }

      return true;
    });
  }, [scopedTasks, period, selectedYear, selectedMonth, selectedWeek, weeks]);

  // Stats
  const totalTasks = periodTasks.length;
  const completedTasks = periodTasks.filter(t => t.status === "Completed" || t.status === "Done").length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const highPriority = periodTasks.filter(t => t.priority === "High").length;

 

  // Status distribution
  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    periodTasks.forEach(t => { counts[t.status] = (counts[t.status] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [periodTasks]);

  // Priority distribution
  const priorityData = useMemo(() => {
    const counts: Record<string, number> = {};
    periodTasks.forEach(t => { counts[t.priority] = (counts[t.priority] || 0) + 1; });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [periodTasks]);
  

  // Department distribution (bar chart)
  const deptData = useMemo(() => {
    const counts: Record<string, { total: number; completed: number }> = {};
   
    periodTasks.forEach(t => {
      const ws = t.assignees?.[0]?.department?.name || "Unknown";
      console.log("wwwwwwwwwwwwwwwwwwwwwwwwwww",ws)
      if (!counts[ws]) counts[ws] = { total: 0, completed: 0 };
      counts[ws].total++;
      if (t.status === "Completed" || t.status === "Done") counts[ws].completed++;
    });
    return Object.entries(counts).map(([name, { total, completed }]) => ({ name, total, completed }));
  }, [periodTasks]);

  // Export as CSV with User column
  const exportExcel = () => {
    const headers = ["Task ID", "Title", "Assigned User", "Status", "Priority", "Department", "Created", "Due Date"];
    const rows = periodTasks.map(t => {
      const assigneeNames = t.assignees?.map(a => `${a.firstName} ${a.lastName}`).join("; ") || "Unassigned";
      return [
        t.taskId, t.title, assigneeNames, t.status, t.priority || "", t.createdAt.split("T")[0], t.dueDate?.split("T")[0] || "",
      ];
    });
    const csv = [headers.join(","), ...rows.map(r => r.map(c => `"${c}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${period}_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Period subtitle
  const getPeriodLabel = () => {
    if (period === "yearly") return `${selectedYear}`;
    if (period === "monthly") return `${MONTHS[selectedMonth]} ${selectedYear}`;
    if (period === "weekly") {
      const week = weeks[selectedWeek];
      return week ? `${MONTHS[selectedMonth]} ${selectedYear} — ${week.label}` : "";
    }
    return "";
  };

  return (
    <div className="flex flex-col min-h-full">
      <div className="px-6 pt-6 pb-4">
        <PageHeader
          title="Reports"
          subtitle={`${activeWorkspace !== "All" ? activeWorkspace + " — " : ""}${getPeriodLabel()}`}
          actions={
            <button onClick={exportExcel} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-secondary transition-all">
              <FileSpreadsheet className="w-4 h-4 text-green-600" />
              Export Excel
            </button>
          }
        />
      </div>

      <div className="px-6 flex-1 space-y-6 pb-8">
        {/* Period Selector */}
        <div className="flex items-center gap-3 flex-wrap">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          {(["weekly", "monthly", "yearly"] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                period === p ? "primary-gradient text-primary-foreground shadow-md" : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        {/* Date Selectors */}
        <div className="flex items-center gap-3 flex-wrap">
          {/* Year selector (always shown) */}
          <div className="relative">
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(Number(e.target.value))}
              className="px-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none pr-8"
            >
              {YEAR_OPTIONS.map(y => (
                <option key={y} value={y} disabled={y > currentYear}>
                  {y} {y > currentYear ? "(future)" : ""}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          </div>

          {/* Month selector (weekly + monthly) */}
          {(period === "weekly" || period === "monthly") && (
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={e => { setSelectedMonth(Number(e.target.value)); setSelectedWeek(0); }}
                className="px-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none pr-8"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i}>{m}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            </div>
          )}

          {/* Week selector (weekly only) */}
          {period === "weekly" && weeks.length > 0 && (
            <div className="relative">
              <select
                value={selectedWeek}
                onChange={e => setSelectedWeek(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-border bg-card text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 appearance-none pr-8"
              >
                {weeks.map((w, i) => (
                  <option key={i} value={i}>{w.label}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            </div>
          )}
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: "Total Tasks", value: totalTasks, color: "text-primary" },
            { label: "Completed", value: completedTasks, color: "text-green-600" },
            { label: "Completion Rate", value: `${completionRate}%`, color: "text-amber-600" },
            { label: "High Priority", value: highPriority, color: "text-red-500" },
          ].map(stat => (
            <div key={stat.label} className="bg-card rounded-xl border border-border p-5">
              <p className="text-xs font-medium text-muted-foreground mb-1">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-2 gap-6">
          {/* Status Distribution - Pie */}
          <div className="bg-card rounded-xl border border-border p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Status Distribution</h3>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || "#9CA3AF"} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No data</div>
            )}
          </div>

          {/* Priority Distribution - Pie */}
          <div className="bg-card rounded-xl border border-border p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Priority Distribution</h3>
            {priorityData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={priorityData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {priorityData.map((entry) => (
                      <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] || "#9CA3AF"} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No data</div>
            )}
          </div>
        </div>

        {/* Department Bar Chart */}
        <div className="bg-card rounded-xl border border-border p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Tasks by Department</h3>
          {deptData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" fill="hsl(252, 82%, 57%)" name="Total Tasks" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" fill="#6EE7B7" name="Completed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">No data</div>
          )}
        </div>

        {/* Task Summary Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Task Summary</h3>
            <span className="text-xs text-muted-foreground">{periodTasks.length} tasks</span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                {["TITLE", "ASSIGNED USER", "STATUS", "PRIORITY", "DEPARTMENT", "DUE DATE"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {periodTasks.slice(0, 20).map((task, i) => (
                <tr key={task.taskId} className={`hover:bg-secondary/40 transition-colors ${i < Math.min(periodTasks.length, 20) - 1 ? "border-b border-border" : ""}`}>
                  <td className="px-4 py-3 text-sm font-medium text-foreground">{task.title}</td>
                  <td className="px-4 py-3 text-sm text-foreground">
                    {task.assignees?.map(a => `${a.firstName} ${a.lastName}`).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: `${STATUS_COLORS[task.status]}20`, color: STATUS_COLORS[task.status] }}>
                      {task.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: `${PRIORITY_COLORS[task.priority]}20`, color: PRIORITY_COLORS[task.priority] }}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{task.assignees?.[0]?.department.name }</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{task.dueDate?.split("T")[0] || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;
