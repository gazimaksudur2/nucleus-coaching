import { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Sheet, SheetContent, SheetTrigger,
} from "@/components/ui/sheet";
import {
  LayoutDashboard, Users, CalendarCheck, GraduationCap, Receipt,
  Settings, LogOut, Atom, Menu, Layers,
} from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; roles?: AppRole[] };

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/batches", label: "Batches", icon: Layers, roles: ["super_admin", "admin", "teacher"] },
  { to: "/students", label: "Students", icon: Users, roles: ["super_admin", "admin", "teacher"] },
  { to: "/attendance", label: "Attendance", icon: CalendarCheck, roles: ["super_admin", "admin", "teacher"] },
  { to: "/exams", label: "Exams & Results", icon: GraduationCap, roles: ["super_admin", "admin", "teacher", "student", "guardian"] },
  { to: "/fees", label: "Fees", icon: Receipt, roles: ["super_admin", "admin", "accountant", "student", "guardian"] },
  { to: "/settings", label: "Settings", icon: Settings },
];

/* ------------------------------------------------------------------ */
/* Sidebar nav (shared between desktop sidebar & mobile sheet)        */
/* ------------------------------------------------------------------ */

function NavLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-1 p-3">
      {items.map((n) => {
        const active = pathname.startsWith(n.to);
        const Icon = n.icon;
        return (
          <Link
            key={n.to}
            to={n.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* User footer (shared)                                               */
/* ------------------------------------------------------------------ */

function UserFooter({
  email,
  initials,
  primaryRole,
  onLogout,
}: {
  email: string;
  initials: string;
  primaryRole: string;
  onLogout: () => void;
}) {
  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="flex items-center gap-3 rounded-lg p-2">
        <Avatar className="h-9 w-9">
          <AvatarFallback className="bg-sidebar-accent text-sidebar-accent-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 overflow-hidden">
          <div className="truncate text-sm font-medium">{email}</div>
          <div className="text-xs capitalize text-sidebar-foreground/60">
            {primaryRole}
          </div>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={onLogout}
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* AppShell                                                           */
/* ------------------------------------------------------------------ */

export function AppShell() {
  const { user, roles, hasRole, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visible = NAV.filter((n) => !n.roles || hasRole(n.roles));
  const initials = (user?.email ?? "U").slice(0, 2).toUpperCase();
  const primaryRole = roles[0]?.replace("_", " ") ?? "user";

  const handleLogout = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex items-center gap-2 px-6 py-5 border-b border-sidebar-border">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Atom className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-lg font-semibold leading-none">Nucleus</div>
            <div className="text-xs text-sidebar-foreground/60">Coaching Platform</div>
          </div>
        </div>
        <NavLinks items={visible} pathname={location.pathname} />
        <UserFooter
          email={user?.email ?? ""}
          initials={initials}
          primaryRole={primaryRole}
          onLogout={handleLogout}
        />
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col overflow-x-hidden">
        {/* Mobile top bar */}
        <header className="flex items-center gap-3 border-b bg-background px-4 py-3 md:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ml-1">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 bg-sidebar p-0 text-sidebar-foreground">
              <div className="flex items-center gap-2 px-6 py-5 border-b border-sidebar-border">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                  <Atom className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-display text-lg font-semibold leading-none">Nucleus</div>
                  <div className="text-xs text-sidebar-foreground/60">Coaching Platform</div>
                </div>
              </div>
              <NavLinks
                items={visible}
                pathname={location.pathname}
                onNavigate={() => setMobileOpen(false)}
              />
              <UserFooter
                email={user?.email ?? ""}
                initials={initials}
                primaryRole={primaryRole}
                onLogout={handleLogout}
              />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <Atom className="h-5 w-5 text-primary" />
            <span className="font-display font-semibold">Nucleus</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
