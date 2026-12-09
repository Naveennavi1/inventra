import { useEffect, useState } from "react";
import {
  ShoppingCart,
  Truck,
  Package,
  Warehouse,
  IndianRupee,
  Receipt,
  AlertTriangle,
  BarChart3,
  RefreshCw,
  ArrowUpRight
} from "lucide-react";

import { Link } from "react-router-dom";
import api from "../services/api";

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [summary, setSummary] = useState({});
  const [dailySales, setDailySales] = useState([]);
  const [products, setProducts] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [recentSales, setRecentSales] = useState([]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        summaryRes,
        dailyRes,
        productsRes,
        lowStockRes,
        salesRes
      ] = await Promise.all([
        api.get("/analytics/summary"),
        api.get("/analytics/daily"),
        api.get("/products/"),
        api.get("/inventory/low-stock"),
        api.get("/sales/")
      ]);

      setSummary(summaryRes.data || {});
      setDailySales(dailyRes.data || []);
      setProducts(productsRes.data || []);
      setLowStock(lowStockRes.data || []);

      const sales = Array.isArray(salesRes.data)
        ? salesRes.data
        : [];

      setRecentSales(
        [...sales].sort((a, b) => b.id - a.id).slice(0, 6)
      );

    } catch (err) {
      console.error("Dashboard error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    }).format(Number(value || 0));

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const monthString = todayString.slice(0, 7);
  const yearString = todayString.slice(0, 4);

  const todayData = dailySales.find(
    (item) => item.date === todayString
  );

  const monthlyRevenue = dailySales
    .filter((item) => item.date?.startsWith(monthString))
    .reduce((sum, item) => sum + Number(item.revenue || 0), 0);

  const yearlyRevenue = dailySales
    .filter((item) => item.date?.startsWith(yearString))
    .reduce((sum, item) => sum + Number(item.revenue || 0), 0);

  const todayRevenue = Number(todayData?.revenue || 0);

  const todayOrders = Number(todayData?.total_sales || 0);

  const getProductName = (productId) => {
    const product = products.find(
      (item) => item.id === productId
    );

    return product?.name || `Product #${productId}`;
  };

  const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const quickActions = [
    {
      title: "New Sale",
      description: "Create customer bill",
      icon: ShoppingCart,
      color: "action-blue",
      path: "/billing"
    },
    {
      title: "New Purchase",
      description: "Record stock purchase",
      icon: Truck,
      color: "action-green",
      path: "/purchases"
    },
    {
      title: "Manage Products",
      description: "View and manage products",
      icon: Package,
      color: "action-yellow",
      path: "/products"
    },
    {
      title: "Inventory",
      description: "Check available stock",
      icon: Warehouse,
      color: "action-pink",
      path: "/inventory"
    },
    {
      title: "Sales History",
      description: "View previous bills",
      icon: Receipt,
      color: "action-purple",
      path: "/sales"
    },
    {
      title: "Stock Alerts",
      description: "Products needing restock",
      icon: AlertTriangle,
      color: "action-orange",
      path: "/stock-alerts"
    }
  ];

  const maximum = Math.max(
    ...dailySales.map((item) => Number(item.revenue || 0)),
    1
  );

  if (loading) {
    return (
      <div className="inventra-dashboard-loading">
        <RefreshCw className="loading-spinner" size={28} />
        <p>Loading store information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <AlertTriangle size={30} />
        <h2>Dashboard unavailable</h2>
        <p>{error}</p>
        <button
          className="dashboard-primary-button"
          onClick={fetchDashboardData}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="reference-dashboard">

      {/* Dashboard heading */}

      <div className="reference-heading">
        <div>
          <h1>Store Dashboard</h1>
          <p>Welcome back. Here's your store overview.</p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={fetchDashboardData}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Quick action tiles */}

      <section className="reference-actions">

        {quickActions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              to={action.path}
              className={`reference-action-tile ${action.color}`}
              key={action.title}
            >
              <Icon size={23} strokeWidth={2} />

              <strong>{action.title}</strong>

              <span>{action.description}</span>
            </Link>
          );
        })}

      </section>

      {/* Main two-column layout */}

      <div className="reference-main-grid">

        {/* Left column */}

        <div className="reference-left-column">

          {/* Recent transactions */}

          <section className="reference-panel">

            <div className="reference-panel-heading">
              <div>
                <h2>Latest Transactions</h2>
                <p>Recent sales from your store</p>
              </div>

              <Link to="/sales" className="view-all-link">
                View All <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className="reference-table-wrapper">

              <table className="reference-table">
                <thead>
                  <tr>
                    <th>Bill No.</th>
                    <th>Date</th>
                    <th>Items</th>
                    <th>Amount</th>
                    <th>Payment method</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentSales.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="reference-empty">
                        No transactions available yet.
                      </td>
                    </tr>
                  ) : (
                    recentSales.map((sale) => (
                      <tr key={sale.id}>
                        <td>
                          <strong>INV-{sale.id}</strong>
                        </td>

                        <td>{formatDate(sale.sale_date)}</td>

                        <td>
                          {sale.items?.length ?? "-"}
                        </td>

                        <td className="reference-amount">
                          {formatCurrency(sale.total_amount)}
                        </td>

                        <td>{sale.payment_method || "—"}</td>

                        <td>
                          <span className="reference-status">
                            {sale.status || "Recorded"}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

            </div>
          </section>

          {/* Sales chart */}

          <section className="reference-panel sales-chart-panel">

            <div className="reference-panel-heading">
              <div>
                <h2>Sales Overview</h2>
                <p>Daily sales revenue</p>
              </div>

              <span className="chart-period-label">
                Recent Activity
              </span>
            </div>

            <div className="reference-chart">

              {dailySales.length === 0 ? (
                <div className="reference-empty">
                  No sales records available.
                </div>
              ) : (
                [...dailySales].slice(-7).map((item) => {
                  const height =
                    (Number(item.revenue || 0) / maximum) * 100;

                  return (
                    <div
                      className="reference-chart-column"
                      key={item.date}
                    >
                      <span className="reference-chart-value">
                        {formatCurrency(item.revenue)}
                      </span>

                      <div className="reference-chart-track">
                        <div
                          className="reference-chart-bar"
                          style={{
                            height: `${Math.max(height, 2)}%`
                          }}
                          title={formatCurrency(item.revenue)}
                        />
                      </div>

                      <span className="reference-chart-date">
                        {item.date?.slice(5)}
                      </span>
                    </div>
                  );
                })
              )}

            </div>
          </section>

        </div>

        {/* Right column */}

        <div className="reference-right-column">

          {/* Collection overview */}

          <section className="reference-panel">

            <div className="reference-panel-heading">
              <h2>Collection Overview</h2>
            </div>

            <div className="collection-grid">

              <div className="collection-card">
                <span>Today's Sales</span>
                <strong>{formatCurrency(todayRevenue)}</strong>
              </div>

              <div className="collection-card">
                <span>Today's Bills</span>
                <strong>{todayOrders}</strong>
              </div>

              <div className="collection-card">
                <span>This Month</span>
                <strong>{formatCurrency(monthlyRevenue)}</strong>
              </div>

              <div className="collection-card">
                <span>This Year</span>
                <strong>{formatCurrency(yearlyRevenue)}</strong>
              </div>

            </div>

            <div className="collection-total">
              <span>All-time Sales Revenue</span>
              <strong>
                {formatCurrency(summary.total_revenue)}
              </strong>
            </div>

          </section>

          {/* Low stock items */}

          <section className="reference-panel">

            <div className="reference-panel-heading">
              <div>
                <h2>Low Stock Items</h2>
                <p>Products requiring attention</p>
              </div>

              <span className="reference-alert-count">
                {lowStock.length}
              </span>
            </div>

            <div className="reference-stock-list">

              {lowStock.length === 0 ? (
                <div className="reference-stock-empty">
                  <Package size={25} />
                  <strong>Stock looks good!</strong>
                  <span>No low-stock products found.</span>
                </div>
              ) : (
                lowStock.slice(0, 8).map((item) => {
                  const critical =
                    Number(item.quantity) <=
                    Number(item.reorder_level) * 0.5;

                  return (
                    <div
                      className="reference-stock-item"
                      key={item.product_id}
                    >
                      <div className="reference-stock-icon">
                        <Package size={17} />
                      </div>

                      <div className="reference-stock-info">
                        <strong>
                          {getProductName(item.product_id)}
                        </strong>

                        <span>
                          Available: {Number(item.quantity).toFixed(3)}
                          {" · "}
                          Reorder: {Number(item.reorder_level).toFixed(3)}
                        </span>
                      </div>

                      <span
                        className={`reference-stock-badge ${
                          critical ? "critical" : ""
                        }`}
                      >
                        {critical ? "Critical" : "Low"}
                      </span>
                    </div>
                  );
                })
              )}

            </div>

            <Link
              to="/stock-alerts"
              className="reference-stock-footer"
            >
              View All Stock Alerts
              <ArrowUpRight size={14} />
            </Link>

          </section>

          {/* Product count */}

          <section className="reference-product-summary">
            <div className="reference-product-icon">
              <Package size={21} />
            </div>

            <div>
              <span>Registered Products</span>
              <strong>{products.length}</strong>
            </div>
          </section>

        </div>

      </div>

    </div>
  );
}
