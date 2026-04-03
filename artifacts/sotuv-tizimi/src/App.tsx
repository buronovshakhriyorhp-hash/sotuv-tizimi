import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import POSPage from "@/pages/pos";
import ProductsPage from "@/pages/products";
import InventoryPage from "@/pages/inventory";
import CustomersPage from "@/pages/customers";
import SalesPage from "@/pages/sales";
import ExpensesPage from "@/pages/expenses";
import ReportsPage from "@/pages/reports";
import UsersPage from "@/pages/users";
import DeliveriesPage from "@/pages/deliveries";
import WarehousePage from "@/pages/warehouse";
import SuppliersPage from "@/pages/suppliers";
import ShiftsPage from "@/pages/shifts";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { setupAuth } from "@/lib/auth-setup";
import { AppLayout } from "@/components/layout";
import { useEffect } from "react";

setupAuth();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({
  component: Component,
  allowedRoles,
}: {
  component: React.ComponentType;
  allowedRoles?: string[];
}) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    } else if (user && allowedRoles && !allowedRoles.includes(user.role)) {
      setLocation("/dashboard");
    }
  }, [user, isLoading, setLocation, allowedRoles]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) return null;
  if (allowedRoles && !allowedRoles.includes(user.role)) return null;

  return <Component />;
}

function Router() {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (user && location === "/") {
      const roleHome: Record<string, string> = {
        admin: "/dashboard",
        cashier: "/pos",
        warehouse: "/warehouse",
        courier: "/deliveries",
        superadmin: "/dashboard",
      };
      setLocation(roleHome[user.role] ?? "/dashboard");
    } else if (!user && location !== "/login") {
      setLocation("/login");
    }
  }, [user, location, setLocation]);

  return (
    <AppLayout>
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/dashboard">
          <ProtectedRoute component={DashboardPage} allowedRoles={["admin", "cashier", "superadmin"]} />
        </Route>
        <Route path="/pos">
          <ProtectedRoute component={POSPage} allowedRoles={["admin", "cashier", "superadmin"]} />
        </Route>
        <Route path="/products">
          <ProtectedRoute component={ProductsPage} allowedRoles={["admin", "cashier", "superadmin"]} />
        </Route>
        <Route path="/inventory">
          <ProtectedRoute component={InventoryPage} allowedRoles={["admin", "superadmin"]} />
        </Route>
        <Route path="/customers">
          <ProtectedRoute component={CustomersPage} allowedRoles={["admin", "cashier", "superadmin"]} />
        </Route>
        <Route path="/sales">
          <ProtectedRoute component={SalesPage} allowedRoles={["admin", "cashier", "superadmin"]} />
        </Route>
        <Route path="/expenses">
          <ProtectedRoute component={ExpensesPage} allowedRoles={["admin", "superadmin"]} />
        </Route>
        <Route path="/reports">
          <ProtectedRoute component={ReportsPage} allowedRoles={["admin", "superadmin"]} />
        </Route>
        <Route path="/users">
          <ProtectedRoute component={UsersPage} allowedRoles={["admin", "superadmin"]} />
        </Route>
        <Route path="/deliveries">
          <ProtectedRoute component={DeliveriesPage} allowedRoles={["admin", "courier", "superadmin"]} />
        </Route>
        <Route path="/warehouse">
          <ProtectedRoute component={WarehousePage} allowedRoles={["admin", "warehouse", "superadmin"]} />
        </Route>
        <Route path="/suppliers">
          <ProtectedRoute component={SuppliersPage} allowedRoles={["admin", "superadmin"]} />
        </Route>
        <Route path="/shifts">
          <ProtectedRoute component={ShiftsPage} allowedRoles={["admin", "cashier", "superadmin"]} />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
