import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Users,
  Receipt,
  CreditCard,
  BarChart3,
  Settings,
  Truck,
  Box,
  LogOut,
  Store,
  Building2,
  Clock,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const SUPER = ["admin", "superadmin"];
const menuItems = [
  { icon: LayoutDashboard, label: "Bosh sahifa", href: "/dashboard", roles: [...SUPER, "cashier"] },
  { icon: ShoppingCart, label: "Sotuv (POS)", href: "/pos", roles: [...SUPER, "cashier"] },
  { icon: Package, label: "Mahsulotlar", href: "/products", roles: [...SUPER, "cashier"] },
  { icon: Boxes, label: "Ombor", href: "/inventory", roles: SUPER },
  { icon: Users, label: "Mijozlar", href: "/customers", roles: [...SUPER, "cashier"] },
  { icon: Receipt, label: "Sotuvlar", href: "/sales", roles: [...SUPER, "cashier"] },
  { icon: CreditCard, label: "Xarajatlar", href: "/expenses", roles: SUPER },
  { icon: BarChart3, label: "Hisobotlar", href: "/reports", roles: SUPER },
  { icon: Settings, label: "Foydalanuvchilar", href: "/users", roles: SUPER },
  { icon: Truck, label: "Yetkazib Berish", href: "/deliveries", roles: [...SUPER, "courier"] },
  { icon: Box, label: "Omborxona", href: "/warehouse", roles: [...SUPER, "warehouse"] },
  { icon: Building2, label: "Yetkazib Beruvchilar", href: "/suppliers", roles: SUPER },
  { icon: Clock, label: "Smena Boshqaruvi", href: "/shifts", roles: [...SUPER, "cashier"] },
];

function AppSidebar() {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();

  if (!user) return null;

  const allowedItems = menuItems.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b">
        <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="bg-primary text-primary-foreground p-2 rounded-lg">
            <Store className="w-5 h-5" />
          </div>
          <div className="font-bold text-lg tracking-tight">Sotuv Tizimi</div>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-2 py-3">
        <SidebarMenu>
          {allowedItems.map((item) => {
            const isActive = location === item.href || location.startsWith(`${item.href}/`);
            return (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton asChild isActive={isActive}>
                  <Link href={item.href} className="flex items-center gap-3">
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
              {user.fullName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col overflow-hidden flex-1 min-w-0">
            <span className="text-sm font-medium truncate">{user.fullName}</span>
            <span className="text-xs text-muted-foreground capitalize">
              {{ admin: "Admin", cashier: "Kassir", warehouse: "Omborchi", courier: "Kuryer", superadmin: "Super Admin" }[user.role] ?? user.role}
            </span>
          </div>
        </div>
        <Button variant="outline" size="sm" className="w-full justify-start gap-2" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          Chiqish
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (!user) {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <main className="flex-1 flex flex-col h-full overflow-hidden">
          <div className="h-14 border-b bg-background flex items-center px-4 shrink-0 lg:hidden">
            <SidebarTrigger />
            <span className="ml-3 font-bold">Sotuv Tizimi</span>
          </div>
          <div className="flex-1 overflow-auto p-4 md:p-6">
            <div className="mx-auto max-w-7xl h-full">
              {children}
            </div>
          </div>
        </main>
      </div>
    </SidebarProvider>
  );
}
