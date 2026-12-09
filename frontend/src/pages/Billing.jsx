import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Package,
  RefreshCw,
  CheckCircle,
} from "lucide-react";

import api from "../services/api";
import "../styles/billing.css";

export default function Billing() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [completedSale, setCompletedSale] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [showPaymentMethods, setShowPaymentMethods] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products/");

      setProducts(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) =>
      `${product.name || ""} ${product.barcode || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [products, search]);

  const addToCart = (product) => {
    setError("");
    setSuccess("");
    setCompletedSale(null);

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return currentCart.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: String(
                  (Number(item.quantity) + 1).toFixed(3)
                ),
              }
            : item
        );
      }

      return [
        ...currentCart,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price || 0),
          unit: product.unit || "piece",
          quantity: "1",
        },
      ];
    });
  };

  const updateQuantity = (productId, value) => {
    setCart((currentCart) =>
      currentCart.map((item) =>
        item.id === productId
          ? { ...item, quantity: value }
          : item
      )
    );
  };

  const validateQuantity = (productId) => {
    setCart((currentCart) =>
      currentCart.map((item) => {
        if (item.id !== productId) return item;

        const quantity = Number(item.quantity);

        return {
          ...item,
          quantity:
            Number.isFinite(quantity) && quantity > 0
              ? String(quantity)
              : "1",
        };
      })
    );
  };

  const changeQuantity = (productId, amount) => {
    setCart((currentCart) =>
      currentCart.map((item) => {
        if (item.id !== productId) return item;

        const currentQuantity = Number(item.quantity) || 0;

        return {
          ...item,
          quantity: String(
            Math.max(
              0.001,
              Number((currentQuantity + amount).toFixed(3))
            )
          ),
        };
      })
    );
  };

  const removeFromCart = (productId) => {
    setCart((currentCart) =>
      currentCart.filter((item) => item.id !== productId)
    );
  };

  const subtotal = cart.reduce((total, item) => {
    const quantity = Number(item.quantity) || 0;

    return total + item.price * quantity;
  }, 0);

  const totalQuantity = cart.reduce(
    (total, item) => total + (Number(item.quantity) || 0),
    0
  );

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);

  const completeSale = async (method) => {
    if (cart.length === 0) {
      setError("Please add products before completing the sale.");
      return;
    }

    const invalidItem = cart.find(
      (item) =>
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0
    );

    if (invalidItem) {
      setError(`Enter a valid quantity for ${invalidItem.name}.`);
      return;
    }

    try {
      setCheckoutLoading(true);
      setError("");
      setSuccess("");

      const salePayload = {
        payment_method: method,
        items: cart.map((item) => ({
          product_id: item.id,
          quantity: Number(item.quantity),
        })),
      };

      const response = await api.post("/sales/", salePayload);

      setCompletedSale({
        ...response.data,
        payment_method: response.data.payment_method || method,
        cartItems: cart.map((item) => ({ ...item })),
        displayedTotal: subtotal,
      });

      setSuccess(
        `Sale completed successfully! Sale ID: ${response.data.id}`
      );

      setCart([]);
      setShowPaymentMethods(false);
      setPaymentMethod(method);

      await fetchProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to complete sale. Please try again."
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <div className="billing-page">
      <div className="billing-heading">
        <div>
          <h1>POS Billing</h1>
          <p>Create a new customer bill and manage your cart.</p>
        </div>

        <button
          className="billing-refresh"
          onClick={fetchProducts}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh Products
        </button>
      </div>

      {error && (
        <div className="billing-error">
          {error}
        </div>
      )}

      {success && (
        <div className="billing-success">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      <div className="billing-layout">

        {/* PRODUCTS */}

        <section className="billing-products">
          <div className="billing-section-heading">
            <div>
              <h2>Products</h2>
              <span>{products.length} products available</span>
            </div>

            <Package size={22} />
          </div>

          <div className="billing-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search product name or barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="billing-message">
              Loading products...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="billing-message">
              No products found.
            </div>
          ) : (
            <div className="billing-product-grid">
              {filteredProducts.map((product) => (
                <button
                  className="billing-product-card"
                  key={product.id}
                  onClick={() => addToCart(product)}
                >
                  <div className="billing-product-icon">
                    <Package size={23} />
                  </div>

                  <div className="billing-product-info">
                    <h3>{product.name}</h3>

                    <p>
                      {product.unit || "piece"} ·{" "}
                      {product.barcode || "No barcode"}
                    </p>

                    <strong>
                      {formatCurrency(
                        Number(product.price || 0)
                      )}
                    </strong>
                  </div>

                  <span className="billing-add-icon">
                    <Plus size={17} />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* CURRENT BILL */}

        <section className="billing-cart">
          <div className="billing-section-heading">
            <div>
              <h2>Current Bill</h2>
              <span>
                {cart.length} different products
              </span>
            </div>

            <ShoppingCart size={22} />
          </div>

          <div className="billing-cart-items">
            {cart.length === 0 ? (
              <div className="billing-empty-cart">
                <ShoppingCart size={42} />

                <h3>Your cart is empty</h3>

                <p>Select products to start billing.</p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  className="billing-cart-item"
                  key={item.id}
                >
                  <div className="billing-cart-item-info">
                    <h3>{item.name}</h3>

                    <p>
                      {formatCurrency(item.price)} / {item.unit}
                    </p>
                  </div>

                  <div className="billing-quantity">
                    <button
                      type="button"
                      onClick={() =>
                        changeQuantity(item.id, -1)
                      }
                    >
                      <Minus size={14} />
                    </button>

                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={item.quantity}
                      onChange={(e) =>
                        updateQuantity(
                          item.id,
                          e.target.value
                        )
                      }
                      onBlur={() =>
                        validateQuantity(item.id)
                      }
                    />

                    <button
                      type="button"
                      onClick={() =>
                        changeQuantity(item.id, 1)
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <strong className="billing-item-total">
                    {formatCurrency(
                      item.price *
                        (Number(item.quantity) || 0)
                    )}
                  </strong>

                  <button
                    className="billing-remove"
                    onClick={() => removeFromCart(item.id)}
                    title="Remove product"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* BILL SUMMARY */}

          <div className="billing-summary">
            <div className="billing-summary-row">
              <span>Different products</span>
              <strong>{cart.length}</strong>
            </div>

            <div className="billing-summary-row">
              <span>Total quantity</span>
              <strong>{totalQuantity.toFixed(3)}</strong>
            </div>

            <div className="billing-summary-row">
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>

            <div className="billing-grand-total">
              <span>Total Amount</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>

            <button
              className="billing-checkout"
              disabled={
                cart.length === 0 || checkoutLoading
              }
              onClick={() => setShowPaymentMethods(true)}
            >
              <Receipt size={19} />

              {checkoutLoading
                ? "Processing Sale..."
                : "Complete Sale"}
            </button>

            {showPaymentMethods && (
              <div className="billing-payment-options" role="group" aria-label="Choose payment method">
                <p>Choose payment method</p>
                {["Google Pay", "PhonePe", "Credit Card", "Cash"].map((method) => (
                  <button
                    type="button"
                    key={method}
                    disabled={checkoutLoading}
                    onClick={() => completeSale(method)}
                  >
                    {checkoutLoading ? "Processing..." : method}
                  </button>
                ))}
                <button type="button" className="billing-payment-cancel" onClick={() => setShowPaymentMethods(false)} disabled={checkoutLoading}>
                  Cancel
                </button>
              </div>
            )}

            <button
              className="billing-clear"
              disabled={
                cart.length === 0 || checkoutLoading
              }
              onClick={() => {
                setCart([]);
                setError("");
              }}
            >
              Clear Cart
            </button>
          </div>
        </section>
      </div>

      {/* SALE SUCCESS */}

      {completedSale && (
        <div className="billing-sale-result">
          <CheckCircle size={20} />

          <div>
            <strong>Sale successfully recorded</strong>

            <p>
              Sale ID: #{completedSale.id} ·{" "}
              {formatCurrency(
                Number(completedSale.total_amount ??
                  completedSale.displayedTotal)
              )} · Paid via {completedSale.payment_method || "Unknown"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
