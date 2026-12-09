
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Tags,
  Warehouse,
  AlertTriangle,
  Truck,
  BarChart3,
  Settings,
  LogOut,
  Boxes,
  ClipboardList,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const menuGroups = [
    {
      title: "MAIN MENU",
      items: [
        {
          name: "Dashboard",
          path: "/dashboard",
          icon: LayoutDashboard,
        },
        {
          name: "POS Billing",
          path: "/billing",
          icon: ShoppingCart,
          badge: "NEW",
        },
        {
          name: "Sales",
          path: "/sales",
          icon: Receipt,
        },
        {
          name: "Purchases",
          path: "/purchases",
          icon: ClipboardList,
        },
      ],
    },
    {
      title: "INVENTORY MANAGEMENT",
      items: [
        {
          name: "Products",
          path: "/products",
          icon: Package,
        },
        {
          name: "Categories",
          path: "/categories",
          icon: Tags,
        },
        {
          name: "Inventory",
          path: "/inventory",
          icon: Warehouse,
        },
        {
          name: "Stock Alerts",
          path: "/stock-alerts",
          icon: AlertTriangle,
        },
        {
          name: "Suppliers",
          path: "/suppliers",
          icon: Truck,
        },
      ],
    },
    {
      title: "REPORTS & SETTINGS",
      items: [
        {
          name: "Analytics",
          path: "/analytics",
          icon: BarChart3,
        },
        {
          name: "Settings",
          path: "/settings",
          icon: Settings,
        },
      ],
    },
  ];

  return (
    <aside className="sidebar">

      {/* BRAND */}
      <div className="brand">
        <div className="brand-logo">
          <Boxes size={25} />
        </div>

        <div>
          <h2>Inventra</h2>
          <p>Smart Retail Management</p>
        </div>
      </div>

      {/* NAVIGATION */}
      <nav className="sidebar-navigation">

        {menuGroups.map((group) => (
          <div className="menu-group" key={group.title}>

            <p className="menu-label">{group.title}</p>

            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  className={({ isActive }) =>
                    `menu-item ${
                      isActive ? "active" : ""
                    } ${
                      item.path === "/billing"
                        ? "billing-menu-item"
                        : ""
                    }`
                  }
                >
                  <Icon size={19} strokeWidth={2} />

                  <span>{item.name}</span>

                  {item.badge && (
                    <small className="menu-badge">
                      {item.badge}
                    </small>
                  )}
                </NavLink>
              );
            })}

          </div>
        ))}

      </nav>

      {/* USER PROFILE */}
      <div className="sidebar-bottom">

        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.username?.charAt(0)?.toUpperCase() || "U"}
          </div>

          <div className="user-details">
            <h4>{user?.username || "User"}</h4>
            <p>{user?.role || "Staff"}</p>
          </div>
        </div>

        <button
          className="sidebar-logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>

        <div className="sidebar-version">
          Inventra Management System · v2.0
        </div>

      </div>

    </aside>
  );
}
