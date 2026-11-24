import { AlertCircle } from "lucide-react";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router";
import { TopHeader } from "@/components/layout/TopHeader";
import { AdminPage } from "@/features/admin/AdminPage";
import { ProfilePage } from "@/features/auth/ProfilePage";
import { CatalogPage } from "@/features/catalog/CatalogPage";
import { NotFoundPage } from "@/features/not-found/NotFoundPage";
import { MyOrdersPage } from "@/features/orders/MyOrdersPage";
import { OrderDetailPage } from "@/features/orders/OrderDetailPage";
import { useOfflineQueue } from "@/hooks/useOfflineQueue";
import { SolarKitDataProvider } from "@/lib/convex";
import { useAuthStatus, useCurrentUser } from "@/lib/data";

function ProfileIncompleteBanner() {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuthStatus();
  const { user } = useCurrentUser();

  if (
    !isAuthenticated ||
    !user ||
    user.profileCompleted ||
    pathname === "/perfil"
  ) {
    return null;
  }

  return (
    <div className="no-print border-b border-warning-fg/20 bg-warning-bg px-4 py-2.5">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-warning-fg">
        <div className="flex items-center gap-2 font-medium">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Falta completar tu teléfono y CI para poder confirmar pedidos.
          </span>
        </div>
        <Link
          to="/perfil"
          className="font-bold underline hover:opacity-80 shrink-0"
        >
          Completar perfil ahora
        </Link>
      </div>
    </div>
  );
}

function AppShell() {
  const { isAuthenticated } = useAuthStatus();
  const { user } = useCurrentUser();
  const canSyncOrders = Boolean(isAuthenticated && user?.profileCompleted);

  const {
    queuedOrders,
    pendingCount,
    isOnline,
    isSyncing,
    enqueueOrder,
    flushQueue,
    retryOrder,
    discardOrder,
  } = useOfflineQueue({
    canSync: canSyncOrders,
  });

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <TopHeader isOnline={isOnline} pendingCount={pendingCount} />
      <ProfileIncompleteBanner />
      <main className="flex-1">
        <Routes>
          <Route
            path="/"
            element={<CatalogPage enqueueOrder={enqueueOrder} />}
          />
          <Route
            path="/pedidos"
            element={
              <MyOrdersPage
                queuedOrders={queuedOrders}
                isOnline={isOnline}
                isSyncing={isSyncing}
                onFlushQueue={() => flushQueue(false)}
                onRetryOrder={retryOrder}
                onDiscardOrder={discardOrder}
              />
            }
          />
          <Route
            path="/pedidos/:orderId"
            element={<OrderDetailPage isOnline={isOnline} />}
          />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <SolarKitDataProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </SolarKitDataProvider>
  );
}

export default App;
