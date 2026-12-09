import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, Bell, CalendarDays, Package, Receipt, Truck, Tags, ClipboardList, AlertTriangle, X } from "lucide-react";
import api from "../services/api";

const paths = { Products: "/products", Sales: "/sales", Purchases: "/purchases", Suppliers: "/suppliers", Categories: "/categories", "Stock alert": "/stock-alerts" };
const titleByPath = { "/dashboard": "Dashboard", "/billing": "POS Billing", "/sales": "Sales", "/purchases": "Purchases", "/products": "Products", "/categories": "Categories", "/inventory": "Inventory", "/stock-alerts": "Stock Alerts", "/suppliers": "Suppliers", "/analytics": "Analytics", "/settings": "Settings" };

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const rootRef = useRef(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationError, setNotificationError] = useState("");
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const loadNotifications = async () => {
    setNotificationsLoading(true); setNotificationError("");
    const [stockRes, reorderRes, expiryRes, productsRes] = await Promise.allSettled([
      api.get("/inventory/low-stock"), api.get("/reorder/recommendations"), api.get("/expiry/"), api.get("/products/")
    ]);
    const list = [];
    const productNames = productsRes.status === "fulfilled" ? Object.fromEntries((productsRes.value.data || []).map((p) => [p.id, p.name])) : {};
    if (stockRes.status === "fulfilled") (stockRes.value.data || []).forEach((row) => list.push({ id: `stock-${row.product_id}`, title: "Low stock", detail: `${productNames[row.product_id] || `Product #${row.product_id}`}: ${row.quantity} remaining (reorder at ${row.reorder_level})`, kind: "Stock alert" }));
    if (reorderRes.status === "fulfilled") (reorderRes.value.data || []).filter((row) => row.priority === "CRITICAL").forEach((row) => list.push({ id: `reorder-${row.product_id}`, title: "Critical reorder", detail: `${row.product_name}: order ${row.recommended_quantity} units`, kind: "Stock alert" }));
    if (expiryRes.status === "fulfilled") (expiryRes.value.data || []).forEach((row) => list.push({ id: `expiry-${row.batch_id}`, title: "Expiry alert", detail: `${row.product_name} batch ${row.batch_number}: ${row.status} (${row.days_remaining} days)`, kind: "Stock alert" }));
    if ([stockRes, reorderRes, expiryRes].every((item) => item.status === "rejected")) setNotificationError("Could not load notifications.");
    setNotifications(list); setNotificationsLoading(false);
  };

  useEffect(() => { loadNotifications(); }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) { setResults([]); setSearching(false); return undefined; }
    let active = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      const [products, suppliers, categories, sales, purchases] = await Promise.allSettled([
        api.get("/products/"), api.get("/suppliers/"), api.get("/categories/"), api.get("/sales/"), api.get("/purchases/")
      ]);
      const found = [];
      if (products.status === "fulfilled") (products.value.data || []).filter((r) => `${r.name} ${r.barcode || ""} ${r.description || ""}`.toLowerCase().includes(term.toLowerCase())).forEach((r) => found.push({ id: `p-${r.id}`, kind: "Products", name: r.name, detail: [r.barcode, `₹${r.price}`].filter(Boolean).join(" · "), icon: Package }));
      if (suppliers.status === "fulfilled") (suppliers.value.data || []).filter((r) => `${r.name} ${r.phone} ${r.email || ""}`.toLowerCase().includes(term.toLowerCase())).forEach((r) => found.push({ id: `s-${r.id}`, kind: "Suppliers", name: r.name, detail: r.phone, icon: Truck }));
      if (categories.status === "fulfilled") (categories.value.data || []).filter((r) => `${r.name} ${r.description || ""}`.toLowerCase().includes(term.toLowerCase())).forEach((r) => found.push({ id: `c-${r.id}`, kind: "Categories", name: r.name, detail: r.description || "Category", icon: Tags }));
      if (sales.status === "fulfilled") (sales.value.data || []).filter((r) => `inv-${r.id} ${r.payment_method || ""} ${r.status || ""}`.toLowerCase().includes(term.toLowerCase())).forEach((r) => found.push({ id: `sale-${r.id}`, kind: "Sales", name: `Invoice #${r.id}`, detail: `${r.payment_method || "Payment not recorded"} · ₹${r.total_amount}`, icon: Receipt }));
      if (purchases.status === "fulfilled") (purchases.value.data || []).filter((r) => `po-${r.id} ${r.status || ""}`.toLowerCase().includes(term.toLowerCase())).forEach((r) => found.push({ id: `purchase-${r.id}`, kind: "Purchases", name: `Purchase #${r.id}`, detail: `₹${r.total_amount}`, icon: ClipboardList }));
      if (active) { setResults(found.slice(0, 10)); setSearching(false); }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);

  useEffect(() => {
    const close = (event) => { if (!rootRef.current?.contains(event.target)) { setSearchOpen(false); setNotificationOpen(false); } };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pageTitle = useMemo(() => titleByPath[location.pathname] || "Inventra", [location.pathname]);
  const chooseResult = (result) => { navigate(paths[result.kind] || "/dashboard"); setSearchOpen(false); setQuery(""); };

  return <header className="header" ref={rootRef}>
    <div><h2>{pageTitle}</h2><p>{pageTitle === "Dashboard" ? "Welcome back! Here's what's happening in your store." : `Manage ${pageTitle.toLowerCase()} for your store.`}</p></div>
    <div className="header-actions">
      <div className="header-search-wrap">
        <div className="search-box"><Search size={18} /><input aria-label="Search products, sales, suppliers and more" placeholder="Search anything..." value={query} onFocus={() => setSearchOpen(true)} onChange={(e) => { setQuery(e.target.value); setSearchOpen(true); }} onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); if (e.key === "Enter" && results[0]) chooseResult(results[0]); }} />{query && <button className="search-clear" aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</div>
        {searchOpen && query.trim().length >= 2 && <div className="header-popover search-results"><div className="popover-heading">Search results</div>{searching ? <div className="popover-empty">Searching…</div> : results.length ? results.map((r) => { const Icon = r.icon; return <button className="search-result" key={r.id} onClick={() => chooseResult(r)}><Icon size={17} /><span><strong>{r.name}</strong><small>{r.kind} · {r.detail}</small></span></button>; }) : <div className="popover-empty">No results for “{query.trim()}”.</div>}</div>}
      </div>
      <div className="notification-wrap">
        <button className="icon-button" aria-label="Notifications" aria-expanded={notificationOpen} onClick={() => { const open = !notificationOpen; setNotificationOpen(open); setSearchOpen(false); if (open) loadNotifications(); }}><Bell size={19} />{notifications.length > 0 && <span className="notification-dot" />}</button>
        {notificationOpen && <div className="header-popover notification-panel"><div className="popover-heading"><span>Notifications</span><button onClick={loadNotifications} aria-label="Refresh notifications">Refresh</button></div>{notificationsLoading ? <div className="popover-empty">Loading notifications…</div> : notificationError ? <div className="popover-empty">{notificationError}</div> : notifications.length ? notifications.map((n) => <button className="notification-item" key={n.id} onClick={() => { navigate(paths[n.kind]); setNotificationOpen(false); }}><AlertTriangle size={17} /><span><strong>{n.title}</strong><small>{n.detail}</small></span></button>) : <div className="popover-empty">You’re all caught up. No stock or expiry alerts.</div>}</div>}
      </div>
      <div className="date-box"><CalendarDays size={18} /><span>{new Date().toLocaleDateString("en-IN")}</span></div>
    </div>
  </header>;
}
