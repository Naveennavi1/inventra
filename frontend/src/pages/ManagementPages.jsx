import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value || 0));
const date = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "—";

function useRows(endpoint) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const refresh = async () => {
    setBusy(true); setError("");
    try { const { data } = await api.get(endpoint); setRows(Array.isArray(data) ? data : []); }
    catch (e) { setError(e.response?.data?.detail || `Could not load ${endpoint}.`); }
    finally { setBusy(false); }
  };
  useEffect(() => { refresh(); }, [endpoint]);
  return { rows, setRows, busy, error, refresh };
}

function TablePage({ title, description, endpoint, columns, addLabel, fields, createEndpoint, onCreated }) {
  const { rows, busy, error, refresh } = useRows(endpoint);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({});
  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      const payload = Object.fromEntries(fields.map((f) => [f.name, f.type === "number" ? Number(form[f.name]) : (form[f.name] || null)]));
      await api.post(createEndpoint || endpoint, payload);
      setCreating(false); setForm({}); setMessage(`${title.slice(0, -1)} added.`); await refresh(); onCreated?.();
    } catch (e) { setMessage(e.response?.data?.detail || `Could not save ${title.toLowerCase()}.`); }
    finally { setSaving(false); }
  };
  return <section className="management-page">
    <div className="management-heading"><div><h1>{title}</h1><p>{description}</p></div><div className="management-actions"><button onClick={refresh}>Refresh</button>{fields && <button className="primary" onClick={() => setCreating((v) => !v)}>{creating ? "Cancel" : addLabel || "Add new"}</button>}</div></div>
    {(error || message) && <div className={error ? "management-notice error" : "management-notice"}>{error || message}</div>}
    {creating && fields && <form className="management-form" onSubmit={submit}><h2>{addLabel || "Add new"}</h2><div className="management-form-grid">{fields.map((f) => <label key={f.name}>{f.label}{f.options ? <select required={f.required !== false} value={form[f.name] || ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}><option value="">Select…</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : <input required={f.required !== false} type={f.type || "text"} min={f.type === "number" ? "0" : undefined} step={f.type === "number" ? "any" : undefined} value={form[f.name] || ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />}</label>)}</div><button className="primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button></form>}
    <div className="management-table-wrap"><table className="management-table"><thead><tr>{columns.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead><tbody>{busy ? <tr><td colSpan={columns.length}>Loading…</td></tr> : rows.length ? rows.map((row, i) => <tr key={row.id ?? i}>{columns.map((c) => <td key={c.label}>{c.render ? c.render(row) : (row[c.key] ?? "—")}</td>)}</tr>) : <tr><td colSpan={columns.length}>No records yet.</td></tr>}</tbody></table></div>
  </section>;
}

export function SalesPage() { return <TablePage title="Sales" description="Completed transactions and the payment method recorded for each sale." endpoint="/sales/" columns={[{ label: "Invoice", key: "id", render: (r) => `INV-${r.id}` }, { label: "Date", key: "sale_date", render: (r) => date(r.sale_date) }, { label: "Items", key: "items", render: (r) => r.items?.length ?? 0 }, { label: "Payment method", key: "payment_method" }, { label: "Amount", key: "total_amount", render: (r) => money(r.total_amount) }, { label: "Status", key: "status" }]} />; }

export function ProductsPage() {
  const { rows: cats } = useRows("/categories/"); const { rows: suppliers } = useRows("/suppliers/");
  return <TablePage title="Products" description="Manage your product catalogue and selling prices." endpoint="/products/" addLabel="Add product" fields={[{ name: "name", label: "Product name" }, { name: "barcode", label: "Barcode", required: false }, { name: "price", label: "Selling price", type: "number" }, { name: "purchase_price", label: "Purchase price", type: "number" }, { name: "unit", label: "Unit", required: false }, { name: "category_id", label: "Category", type: "number", options: cats.map((x) => ({ value: x.id, label: x.name })) }, { name: "supplier_id", label: "Supplier", type: "number", options: suppliers.map((x) => ({ value: x.id, label: x.name })) }, { name: "description", label: "Description", required: false }]} columns={[{ label: "Name", key: "name" }, { label: "Barcode", key: "barcode" }, { label: "Price", key: "price", render: (r) => money(r.price) }, { label: "Unit", key: "unit" }, { label: "Category", key: "category_id", render: (r) => cats.find((x) => x.id === r.category_id)?.name || r.category_id }, { label: "Supplier", key: "supplier_id", render: (r) => suppliers.find((x) => x.id === r.supplier_id)?.name || r.supplier_id }]} />;
}

export function CategoriesPage() { return <TablePage title="Categories" description="Group products into categories." endpoint="/categories/" fields={[{ name: "name", label: "Category name" }, { name: "description", label: "Description", required: false }]} columns={[{ label: "Name", key: "name" }, { label: "Description", key: "description" }]} />; }

export function SuppliersPage() { return <TablePage title="Suppliers" description="Keep supplier contact details available for purchasing." endpoint="/suppliers/" fields={[{ name: "name", label: "Supplier name" }, { name: "phone", label: "Phone" }, { name: "email", label: "Email", type: "email", required: false }, { name: "address", label: "Address", required: false }]} columns={[{ label: "Supplier", key: "name" }, { label: "Phone", key: "phone" }, { label: "Email", key: "email" }, { label: "Address", key: "address" }]} />; }

export function InventoryPage() {
  const { rows: stock, busy, error, refresh } = useRows("/inventory/"); const { rows: products } = useRows("/products/");
  const names = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p.name])), [products]);
  const [form, setForm] = useState({ product_id: "", movement_type: "IN", quantity: "", note: "" }); const [notice, setNotice] = useState("");
  const adjust = async (e) => { e.preventDefault(); setNotice(""); try { await api.post(`/inventory/${form.product_id}/movement`, { movement_type: form.movement_type, quantity: Number(form.quantity), note: form.note || null }); setNotice("Stock updated."); setForm({ ...form, quantity: "", note: "" }); refresh(); } catch (err) { setNotice(err.response?.data?.detail || "Unable to update stock."); } };
  return <section className="management-page"><div className="management-heading"><div><h1>Inventory</h1><p>Review current stock and record incoming or outgoing stock movements.</p></div><button onClick={refresh}>Refresh</button></div>{(error || notice) && <div className="management-notice">{error || notice}</div>}<form className="management-form management-stock-form" onSubmit={adjust}><label>Product<select required value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}><option value="">Select product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Movement<select value={form.movement_type} onChange={(e) => setForm({ ...form, movement_type: e.target.value })}><option value="IN">Stock in</option><option value="OUT">Stock out</option></select></label><label>Quantity<input required type="number" min="0.001" step="0.001" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></label><label>Note<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label><button className="primary">Update stock</button></form><div className="management-table-wrap"><table className="management-table"><thead><tr><th>Product</th><th>Quantity</th><th>Reorder level</th><th>Updated</th></tr></thead><tbody>{busy ? <tr><td colSpan="4">Loading…</td></tr> : stock.map((r) => <tr key={r.id}><td>{names[r.product_id] || `Product ${r.product_id}`}</td><td>{r.quantity}</td><td>{r.reorder_level}</td><td>{date(r.updated_at)}</td></tr>)}</tbody></table></div></section>;
}

export function StockAlertsPage() { return <><TablePage title="Stock Alerts" description="Products at or below their reorder level." endpoint="/inventory/low-stock" columns={[{ label: "Product ID", key: "product_id" }, { label: "Current quantity", key: "quantity" }, { label: "Reorder level", key: "reorder_level" }]} /><TablePage title="Reorder recommendations" description="Suggested stock quantities based on recent movement." endpoint="/reorder/recommendations" columns={[{ label: "Product", key: "product_name" }, { label: "Priority", key: "priority" }, { label: "Current stock", key: "current_stock" }, { label: "Recommended quantity", key: "recommended_quantity" }]} /><TablePage title="Expiring batches" description="Inventory batches nearing or past expiry." endpoint="/expiry/" columns={[{ label: "Product", key: "product_name" }, { label: "Batch", key: "batch_number" }, { label: "Quantity", key: "quantity" }, { label: "Expiry", key: "expiry_date" }, { label: "Status", key: "status" }]} /><TablePage title="Slow-moving stock" description="Products with stock and limited recent sales." endpoint="/dead-stock/slow-moving" columns={[{ label: "Product", key: "product_name" }, { label: "Current stock", key: "current_stock" }, { label: "Days since last sale", key: "days_since_last_sale" }, { label: "Stock value", key: "stock_value", render: (r) => money(r.stock_value) }]} /></>; }

export function PurchasesPage() {
  const { rows, busy, error, refresh } = useRows("/purchases/"); const { rows: suppliers } = useRows("/suppliers/"); const { rows: products } = useRows("/products/");
  const productNames = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p.name])), [products]);
  const [open, setOpen] = useState(false); const [saving, setSaving] = useState(false); const [notice, setNotice] = useState("");
  const [supplierId, setSupplierId] = useState(""); const [items, setItems] = useState([{ product_id: "", quantity: "", unit_price: "" }]);
  const chooseProduct = (index, id) => { const product = products.find((p) => String(p.id) === id); setItems((current) => current.map((item, i) => i === index ? { ...item, product_id: id, unit_price: product?.purchase_price ?? "" } : item)); };
  const updateItem = (index, key, value) => setItems((current) => current.map((item, i) => i === index ? { ...item, [key]: value } : item));
  const submit = async (e) => { e.preventDefault(); setSaving(true); setNotice(""); try { await api.post("/purchases/", { supplier_id: Number(supplierId), items: items.map((i) => ({ product_id: Number(i.product_id), quantity: Number(i.quantity), unit_price: Number(i.unit_price) })) }); setOpen(false); setItems([{ product_id: "", quantity: "", unit_price: "" }]); setNotice("Purchase received and inventory updated."); refresh(); } catch (err) { setNotice(err.response?.data?.detail || "Unable to record purchase."); } finally { setSaving(false); } };
  return <section className="management-page"><div className="management-heading"><div><h1>Purchases</h1><p>Record supplier deliveries. Receiving a purchase adds its quantities to inventory.</p></div><div className="management-actions"><button onClick={refresh}>Refresh</button><button className="primary" onClick={() => setOpen((v) => !v)}>{open ? "Cancel" : "Record purchase"}</button></div></div>{(error || notice) && <div className={error ? "management-notice error" : "management-notice"}>{error || notice}</div>}{open && <form className="management-form" onSubmit={submit}><h2>Receive purchase</h2><div className="management-form-grid"><label>Supplier<select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}><option value="">Select supplier</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div>{items.map((item, index) => <div className="purchase-item-row" key={index}><label>Product<select required value={item.product_id} onChange={(e) => chooseProduct(index, e.target.value)}><option value="">Select product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Quantity<input required type="number" min="0.001" step="0.001" value={item.quantity} onChange={(e) => updateItem(index, "quantity", e.target.value)} /></label><label>Unit cost<input required type="number" min="0.01" step="0.01" value={item.unit_price} onChange={(e) => updateItem(index, "unit_price", e.target.value)} /></label>{items.length > 1 && <button type="button" onClick={() => setItems((current) => current.filter((_, i) => i !== index))}>Remove</button>}</div>)}<div className="management-actions"><button type="button" onClick={() => setItems((current) => [...current, { product_id: "", quantity: "", unit_price: "" }])}>Add item</button><button className="primary" disabled={saving}>{saving ? "Saving…" : "Receive purchase"}</button></div></form>}<div className="management-table-wrap"><table className="management-table"><thead><tr><th>Purchase</th><th>Date</th><th>Supplier</th><th>Items</th><th>Amount</th><th>Status</th></tr></thead><tbody>{busy ? <tr><td colSpan="6">Loading…</td></tr> : rows.length ? rows.map((r) => <tr key={r.id}><td>PO-{r.id}</td><td>{date(r.purchase_date)}</td><td>{suppliers.find((s) => s.id === r.supplier_id)?.name || `Supplier ${r.supplier_id}`}</td><td>{r.items?.map((i) => `${productNames[i.product_id] || `#${i.product_id}`} × ${i.quantity}`).join(", ") || 0}</td><td>{money(r.total_amount)}</td><td>{r.status}</td></tr>) : <tr><td colSpan="6">No purchases recorded yet.</td></tr>}</tbody></table></div></section>;
}

export function AnalyticsPage() {
  const { rows: daily, busy, error } = useRows("/analytics/daily"); const { rows: top } = useRows("/analytics/best-selling-products"); const [summary, setSummary] = useState(null);
  const localToday = new Date();
  const [reportDate, setReportDate] = useState(`${localToday.getFullYear()}-${String(localToday.getMonth() + 1).padStart(2, "0")}-${String(localToday.getDate()).padStart(2, "0")}`);
  const [collections, setCollections] = useState([]); const [collectionsLoading, setCollectionsLoading] = useState(false); const [collectionsError, setCollectionsError] = useState("");
  useEffect(() => { api.get("/analytics/summary").then((r) => setSummary(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    let active = true;
    setCollectionsLoading(true); setCollectionsError("");
    api.get("/analytics/daily-collections", { params: { report_date: reportDate } })
      .then((r) => { if (active) setCollections(r.data || []); })
      .catch((e) => { if (active) setCollectionsError(e.response?.data?.detail || "Unable to load daily collections."); })
      .finally(() => { if (active) setCollectionsLoading(false); });
    return () => { active = false; };
  }, [reportDate]);
  const collectionTotal = collections.reduce((sum, row) => sum + Number(row.collection || 0), 0);
  const transactionTotal = collections.reduce((sum, row) => sum + Number(row.total_sales || 0), 0);
  return <section className="management-page"><div className="management-heading"><div><h1>Analytics</h1><p>Sales performance and daily collections by payment method.</p></div></div>{error && <div className="management-notice error">{error}</div>}<div className="management-metrics"><article><span>Total sales</span><strong>{summary?.total_sales ?? "—"}</strong></article><article><span>Total revenue</span><strong>{summary ? money(summary.total_revenue) : "—"}</strong></article><article><span>Average order</span><strong>{summary ? money(summary.average_order_value) : "—"}</strong></article></div><div className="daily-collection-heading"><div><h2>Daily collections by payment method</h2><p>See how much was collected through each payment method.</p></div><label>Date<input required type="date" value={reportDate} onChange={(e) => { if (e.target.value) setReportDate(e.target.value); }} /></label></div>{collectionsError && <div className="management-notice error">{collectionsError}</div>}<div className="management-metrics collection-metrics"><article><span>Collections for {reportDate}</span><strong>{money(collectionTotal)}</strong></article><article><span>Transactions</span><strong>{transactionTotal}</strong></article></div><div className="management-table-wrap"><table className="management-table"><thead><tr><th>Payment method</th><th>Transactions</th><th>Collection</th></tr></thead><tbody>{collectionsLoading ? <tr><td colSpan="3">Loading…</td></tr> : <>{collections.map((r) => <tr key={r.payment_method}><td>{r.payment_method}</td><td>{r.total_sales}</td><td>{money(r.collection)}</td></tr>)}<tr className="management-total-row"><td>Total</td><td>{transactionTotal}</td><td>{money(collectionTotal)}</td></tr></>}</tbody></table></div><h2>Daily sales history</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>Date</th><th>Transactions</th><th>Revenue</th></tr></thead><tbody>{busy ? <tr><td colSpan="3">Loading…</td></tr> : daily.map((r) => <tr key={r.date}><td>{r.date}</td><td>{r.total_sales}</td><td>{money(r.revenue)}</td></tr>)}</tbody></table></div><h2>Best-selling products</h2><div className="management-table-wrap"><table className="management-table"><thead><tr><th>Product</th><th>Units sold</th><th>Revenue</th></tr></thead><tbody>{top.map((r) => <tr key={r.product_id}><td>{r.product_name}</td><td>{r.units_sold}</td><td>{money(r.total_revenue)}</td></tr>)}</tbody></table></div></section>;
}

export function SettingsPage() { const [user, setUser] = useState(null); const [error, setError] = useState(""); useEffect(() => { api.get("/auth/me").then((r) => setUser(r.data)).catch((e) => setError(e.response?.data?.detail || "Unable to load account.")); }, []); return <section className="management-page"><div className="management-heading"><div><h1>Settings</h1><p>Account details for the signed-in user.</p></div></div>{error && <div className="management-notice error">{error}</div>}<div className="management-form"><h2>Account</h2><p><b>Username:</b> {user?.username || "Loading…"}</p><p><b>Role:</b> {user?.role || "—"}</p><p><b>Email:</b> {user?.email || "—"}</p></div></section>; }
