import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";

import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import Billing from "./pages/Billing";
import { AnalyticsPage, CategoriesPage, InventoryPage, ProductsPage, PurchasesPage, SalesPage, SettingsPage, StockAlertsPage, SuppliersPage } from "./pages/ManagementPages";

import "./styles/global.css";
import "./styles/management.css";

function MainLayout() {

  return (
    <div className="app-layout">

      <Sidebar />

      <main className="main-content">

        <Header />

        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/billing" element={<Billing />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/stock-alerts" element={<StockAlertsPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>

      </main>

    </div>
  );
}

function App() {

  return (

    <AuthProvider>

      <BrowserRouter>

        <Routes>

          <Route path="/login" element={<Login />} />

          <Route element={<ProtectedRoute />}>

            <Route path="/*" element={<MainLayout />} />

          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />

        </Routes>

      </BrowserRouter>

    </AuthProvider>

  );
}

export default App;
