import { useState, useEffect, useRef } from "react";

// ===================== STORAGE =====================
const storage = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

// ===================== INITIAL DATA =====================
const INIT_SHOP = {
  name: "S&R Lapak",
  logo: null,
  address: "Jl. Contoh No. 1, Jakarta",
  phone: "08123456789",
  hours: "08:00 - 22:00",
  qrisImg: null,
  ig: "@snr.lapak",
  tiktok: "@snr.lapak",
};

const INIT_MENU = [
  { id: 1, name: "Nasi Goreng Spesial", price: 25000, category: "Makanan", desc: "Nasi goreng dengan telur, ayam, dan sayuran segar", img: null, available: true, weeklyFav: true },
  { id: 2, name: "Mie Ayam Bakso", price: 20000, category: "Makanan", desc: "Mie ayam dengan bakso sapi kenyal dan kaldu gurih", img: null, available: true, weeklyFav: false },
  { id: 3, name: "Es Teh Manis", price: 5000, category: "Minuman", desc: "Teh manis dingin segar", img: null, available: true, weeklyFav: true },
  { id: 4, name: "Es Jeruk", price: 7000, category: "Minuman", desc: "Jeruk peras segar dengan es batu", img: null, available: true, weeklyFav: false },
  { id: 5, name: "Sate Ayam (10 tusuk)", price: 20000, category: "Makanan", desc: "Sate ayam dengan bumbu kacang spesial", img: null, available: true, weeklyFav: false },
];

const INIT_CREDS = { email: "antutusiast@gmail.com", password: "Indonesia" };
const INIT_ORDERS = [];
const INIT_RATINGS = [];

// ===================== HELPERS =====================
const fmt = (n) => "Rp " + n.toLocaleString("id-ID");
const genId = () => Date.now() + Math.random().toString(36).slice(2);
const toBase64 = (file) => new Promise((res) => { const r = new FileReader(); r.onload = (e) => res(e.target.result); r.readAsDataURL(file); });

// ===================== ICONS =====================
const Icon = ({ d, size = 20, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

// ===================== APP =====================
export default function App() {
  const [view, setView] = useState("buyer"); // buyer | seller | login
  const [menu, setMenu] = useState(() => storage.get("snr_menu", INIT_MENU));
  const [orders, setOrders] = useState(() => storage.get("snr_orders", INIT_ORDERS));
  const [ratings, setRatings] = useState(() => storage.get("snr_ratings", INIT_RATINGS));
  const [shop, setShop] = useState(() => storage.get("snr_shop", INIT_SHOP));
  const [creds, setCreds] = useState(() => storage.get("snr_creds", INIT_CREDS));
  const [sellerLoggedIn, setSellerLoggedIn] = useState(false);

  useEffect(() => { storage.set("snr_menu", menu); }, [menu]);
  useEffect(() => { storage.set("snr_orders", orders); }, [orders]);
  useEffect(() => { storage.set("snr_ratings", ratings); }, [ratings]);
  useEffect(() => { storage.set("snr_shop", shop); }, [shop]);
  useEffect(() => { storage.set("snr_creds", creds); }, [creds]);

  const addOrder = (order) => setOrders(prev => [order, ...prev]);
  const updateOrder = (id, patch) => setOrders(prev => prev.map(o => o.id === id ? { ...o, ...patch } : o));
  const addRating = (r) => setRatings(prev => [r, ...prev]);

  if (view === "login") return <LoginPage creds={creds} onLogin={() => { setSellerLoggedIn(true); setView("seller"); }} onBack={() => setView("buyer")} />;
  if (view === "seller" && sellerLoggedIn) return <SellerDashboard menu={menu} setMenu={setMenu} orders={orders} updateOrder={updateOrder} shop={shop} setShop={setShop} creds={creds} setCreds={setCreds} onLogout={() => { setSellerLoggedIn(false); setView("buyer"); }} ratings={ratings} />;

  return (
    <BuyerPage shop={shop} menu={menu} onAddOrder={addOrder} onGoSeller={() => setView("login")} ratings={ratings} onAddRating={addRating} orders={orders} />
  );
}

// ===================== BUYER PAGE =====================
function BuyerPage({ shop, menu, onAddOrder, onGoSeller, ratings, onAddRating, orders }) {
  const [cart, setCart] = useState([]);
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [ratingModal, setRatingModal] = useState(null); // orderId
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Semua");
  const [toast, setToast] = useState(null);
  const [activeOrderId, setActiveOrderId] = useState(null);

  const categories = ["Semua", ...new Set(menu.map(m => m.category))];
  const filtered = menu.filter(m => m.available && (catFilter === "Semua" || m.category === catFilter) && m.name.toLowerCase().includes(search.toLowerCase()));
  const cartTotal = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const addToCart = (item) => {
    setCart(prev => {
      const ex = prev.find(c => c.id === item.id);
      if (ex) return prev.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { ...item, qty: 1 }];
    });
    showToast(`${item.name} ditambahkan! 🛒`);
  };

  const changeQty = (id, delta) => {
    setCart(prev => {
      const updated = prev.map(c => c.id === id ? { ...c, qty: c.qty + delta } : c).filter(c => c.qty > 0);
      return updated;
    });
  };

  const handleCheckout = (info) => {
    const order = {
      id: genId(),
      ...info,
      items: cart,
      total: cartTotal,
      status: "pending",
      createdAt: new Date().toISOString(),
      ratingGiven: false,
    };
    onAddOrder(order);
    setActiveOrderId(order.id);
    setCart([]);
    setCheckoutModal(false);
    showToast("Pesanan masuk! Menunggu konfirmasi penjual 🎉");
  };

  // Check if active order is done
  const activeOrder = activeOrderId ? orders.find(o => o.id === activeOrderId) : null;
  useEffect(() => {
    if (activeOrder && activeOrder.status === "done" && !activeOrder.ratingGiven) {
      setTimeout(() => setRatingModal(activeOrder.id), 500);
    }
  }, [activeOrder]);

  const avgRating = ratings.length ? (ratings.reduce((s, r) => s + r.food, 0) / ratings.length).toFixed(1) : null;

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", color: "#f0f0f0", fontFamily: "'Syne', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #111; } ::-webkit-scrollbar-thumb { background: #ff3c5f; border-radius: 4px; }
        .menu-card { transition: transform .2s, box-shadow .2s; cursor: pointer; }
        .menu-card:hover { transform: translateY(-4px); box-shadow: 0 12px 40px rgba(255,60,95,.2); }
        .btn-primary { background: linear-gradient(135deg, #ff3c5f, #ff6b35); border: none; color: #fff; font-family: 'Syne', sans-serif; font-weight: 700; cursor: pointer; border-radius: 12px; transition: all .2s; }
        .btn-primary:hover { transform: scale(1.03); filter: brightness(1.1); }
        .btn-ghost { background: transparent; border: 1.5px solid rgba(255,255,255,.15); color: #f0f0f0; font-family: 'Syne', sans-serif; cursor: pointer; border-radius: 12px; transition: all .2s; }
        .btn-ghost:hover { border-color: #ff3c5f; color: #ff3c5f; }
        .badge { display: inline-flex; align-items: center; gap: 4px; background: linear-gradient(135deg, #ff3c5f22, #ff6b3522); border: 1px solid #ff3c5f55; border-radius: 20px; padding: 2px 10px; font-size: 11px; color: #ff6b35; font-weight: 700; }
        .tag { display: inline-block; background: #1e1e1e; border-radius: 8px; padding: 4px 10px; font-size: 12px; color: #aaa; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.8); backdrop-filter: blur(8px); z-index: 100; display: flex; align-items: flex-end; justify-content: center; animation: fadeIn .2s; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .modal-sheet { background: #141414; border-radius: 24px 24px 0 0; width: 100%; max-width: 480px; padding: 24px; max-height: 90vh; overflow-y: auto; animation: slideUp .3s cubic-bezier(.16,1,.3,1); }
        @keyframes slideUp { from { transform: translateY(60px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .star { cursor: pointer; transition: color .1s; font-size: 28px; }
        .input-field { background: #1e1e1e; border: 1.5px solid #2a2a2a; border-radius: 12px; padding: 12px 16px; color: #f0f0f0; font-family: 'DM Sans', sans-serif; font-size: 15px; width: 100%; outline: none; transition: border-color .2s; }
        .input-field:focus { border-color: #ff3c5f; }
        .toast { position: fixed; bottom: 100px; left: 50%; transform: translateX(-50%); background: #1e1e1e; border: 1px solid #ff3c5f55; padding: 12px 24px; border-radius: 40px; font-size: 14px; font-weight: 600; color: #fff; z-index: 999; animation: toastIn .3s; white-space: nowrap; }
        @keyframes toastIn { from { transform: translateX(-50%) translateY(20px); opacity: 0; } to { transform: translateX(-50%) translateY(0); opacity: 1; } }
        .cart-fab { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 50; min-width: 200px; }
        .noise { background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E"); }
        .qty-btn { width: 28px; height: 28px; border-radius: 8px; border: none; cursor: pointer; font-size: 16px; display: flex; align-items: center; justify-content: center; transition: all .15s; }
        select.input-field { appearance: none; }
        .glow-red { text-shadow: 0 0 20px rgba(255,60,95,.5); }
        .section-title { font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }
        .order-status-badge { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700; }
      `}</style>

      {/* HEADER */}
      <header style={{ padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #1a1a1a", position: "sticky", top: 0, background: "rgba(10,10,10,.95)", backdropFilter: "blur(12px)", zIndex: 40 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {shop.logo ? <img src={shop.logo} alt="logo" style={{ height: 40, objectFit: "contain" }} /> :
            <div style={{ width: 40, height: 40, borderRadius: 12, background: "linear-gradient(135deg,#ff3c5f,#ff6b35)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 16 }}>S</div>}
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, letterSpacing: -0.5 }}>{shop.name}</div>
            <div style={{ fontSize: 11, color: "#666" }}>{shop.hours}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {avgRating && <div style={{ fontSize: 13, color: "#ffd166", fontWeight: 700 }}>★ {avgRating}</div>}
          <button className="btn-ghost" style={{ padding: "8px 14px", fontSize: 12, fontWeight: 600 }} onClick={onGoSeller}>Penjual</button>
        </div>
      </header>

      {/* HERO */}
      <div style={{ padding: "28px 20px 16px", background: "linear-gradient(180deg, #0f0f0f 0%, #0a0a0a 100%)", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, background: "radial-gradient(circle, rgba(255,60,95,.15) 0%, transparent 70%)", borderRadius: "50%" }} />
        <div style={{ fontSize: 13, color: "#ff3c5f", fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>🔥 Buka sekarang</div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: -1, lineHeight: 1.2, marginBottom: 4 }}>
          Pesan Makanan<br /><span className="glow-red" style={{ color: "#ff3c5f" }}>Favoritmu 🍜</span>
        </div>
        <div style={{ fontSize: 13, color: "#555", fontFamily: "'DM Sans', sans-serif" }}>{shop.address}</div>
        {/* Search */}
        <div style={{ marginTop: 20, position: "relative" }}>
          <input className="input-field" placeholder="Cari makanan..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40 }} />
          <div style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#555" }}>
            <Icon d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0" size={16} />
          </div>
        </div>
      </div>

      {/* CATEGORIES */}
      <div style={{ padding: "12px 20px", display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none" }}>
        {categories.map(cat => (
          <button key={cat} onClick={() => setCatFilter(cat)} style={{ padding: "8px 18px", borderRadius: 20, border: "none", cursor: "pointer", fontFamily: "'Syne', sans-serif", fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", background: catFilter === cat ? "linear-gradient(135deg, #ff3c5f, #ff6b35)" : "#1a1a1a", color: catFilter === cat ? "#fff" : "#888", transition: "all .2s" }}>
            {cat}
          </button>
        ))}
      </div>

      {/* WEEKLY FAV */}
      {filtered.some(m => m.weeklyFav) && (
        <div style={{ padding: "4px 20px 16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span className="section-title">⭐ Favorit Minggu Ini</span>
          </div>
          <div style={{ display: "flex", gap: 12, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 4 }}>
            {filtered.filter(m => m.weeklyFav).map(item => (
              <FavCard key={item.id} item={item} onAdd={addToCart} cartQty={cart.find(c => c.id === item.id)?.qty || 0} onChange={changeQty} />
            ))}
          </div>
        </div>
      )}

      {/* MENU GRID */}
      <div style={{ padding: "0 20px 120px" }}>
        <div className="section-title" style={{ marginBottom: 14 }}>Menu</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {filtered.map(item => (
            <MenuCard key={item.id} item={item} onAdd={addToCart} cartQty={cart.find(c => c.id === item.id)?.qty || 0} onChange={changeQty} />
          ))}
        </div>
        {filtered.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: "#444", fontFamily: "'DM Sans', sans-serif" }}>Tidak ada menu ditemukan 🍽️</div>}
      </div>

      {/* CART FAB */}
      {cart.length > 0 && (
        <div className="cart-fab">
          <button className="btn-primary" style={{ width: "100%", padding: "16px 24px", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "space-between", boxShadow: "0 8px 32px rgba(255,60,95,.4)" }}
            onClick={() => setCheckoutModal(true)}>
            <span>🛒 {cart.reduce((s, c) => s + c.qty, 0)} item</span>
            <span style={{ fontWeight: 800 }}>{fmt(cartTotal)}</span>
          </button>
        </div>
      )}

      {/* ACTIVE ORDER STATUS */}
      {activeOrder && activeOrder.status !== "done" && !activeOrder.ratingGiven && (
        <div style={{ position: "fixed", top: 70, left: "50%", transform: "translateX(-50%)", background: "#1a1a1a", border: "1px solid #ff3c5f44", borderRadius: 16, padding: "12px 20px", zIndex: 45, maxWidth: "90vw", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: activeOrder.status === "processing" ? "#ffd166" : "#ff3c5f", animation: "pulse 1s infinite" }} />
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            {activeOrder.status === "pending" ? "⏳ Menunggu konfirmasi..." : "👨‍🍳 Pesanan sedang diproses..."}
          </span>
          <style>{`@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .4; } }`}</style>
        </div>
      )}

      {/* TOAST */}
      {toast && <div className="toast">{toast}</div>}

      {/* CHECKOUT MODAL */}
      {checkoutModal && (
        <CheckoutModal shop={shop} cart={cart} total={cartTotal} onChange={changeQty} onClose={() => setCheckoutModal(false)} onOrder={handleCheckout} />
      )}

      {/* RATING MODAL */}
      {ratingModal && (
        <RatingModal orderId={ratingModal} onClose={() => setRatingModal(null)} onSubmit={(r) => {
          onAddRating(r);
          setRatingModal(null);
          setActiveOrderId(null);
          showToast("Terima kasih atas ulasanmu! 💖");
        }} updateOrder={(id, p) => { /* handled above */ }} />
      )}
    </div>
  );
}

// ===================== MENU CARD =====================
function MenuCard({ item, onAdd, cartQty, onChange }) {
  return (
    <div className="menu-card" style={{ background: "#111", borderRadius: 16, overflow: "hidden", border: "1px solid #1a1a1a", position: "relative" }}>
      {item.weeklyFav && <div style={{ position: "absolute", top: 8, left: 8, zIndex: 2, fontSize: 10, fontWeight: 700, background: "#ff3c5f", color: "#fff", borderRadius: 6, padding: "2px 8px" }}>⭐ FAV</div>}
      <div style={{ height: 100, background: item.img ? `url(${item.img}) center/cover` : "linear-gradient(135deg,#1a1a1a,#222)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>
        {!item.img && "🍽️"}
      </div>
      <div style={{ padding: "10px 12px 12px" }}>
        <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.3, marginBottom: 4 }}>{item.name}</div>
        <div style={{ fontSize: 11, color: "#555", fontFamily: "'DM Sans',sans-serif", marginBottom: 8, lineHeight: 1.4 }}>{item.desc}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontWeight: 800, fontSize: 14, color: "#ff6b35" }}>{fmt(item.price)}</div>
          {cartQty === 0 ? (
            <button className="btn-primary" style={{ padding: "6px 12px", fontSize: 12, borderRadius: 10 }} onClick={() => onAdd(item)}>+ Tambah</button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button className="qty-btn" style={{ background: "#1e1e1e", color: "#ff3c5f" }} onClick={() => onChange(item.id, -1)}>−</button>
              <span style={{ fontWeight: 700, fontSize: 14, minWidth: 20, textAlign: "center" }}>{cartQty}</span>
              <button className="qty-btn" style={{ background: "linear-gradient(135deg,#ff3c5f,#ff6b35)", color: "#fff" }} onClick={() => onChange(item.id, 1)}>+</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FavCard({ item, onAdd, cartQty, onChange }) {
  return (
    <div style={{ background: "#111", borderRadius: 20, minWidth: 160, border: "1px solid #ff3c5f33", overflow: "hidden", flexShrink: 0 }}>
      <div style={{ height: 90, background: item.img ? `url(${item.img}) center/cover` : "linear-gradient(135deg,#1f0a10,#1a1a1a)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>
        {!item.img && "⭐"}
      </div>
      <div style={{ padding: "10px 12px 12px" }}>
        <div style={{ fontWeight: 700, fontSize: 13 }}>{item.name}</div>
        <div style={{ fontSize: 13, color: "#ff6b35", fontWeight: 800, margin: "4px 0 8px" }}>{fmt(item.price)}</div>
        {cartQty === 0 ? (
          <button className="btn-primary" style={{ width: "100%", padding: "7px", fontSize: 12, borderRadius: 10 }} onClick={() => onAdd(item)}>+ Tambah</button>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "center" }}>
            <button className="qty-btn" style={{ background: "#1e1e1e", color: "#ff3c5f" }} onClick={() => onChange(item.id, -1)}>−</button>
            <span style={{ fontWeight: 700 }}>{cartQty}</span>
            <button className="qty-btn" style={{ background: "linear-gradient(135deg,#ff3c5f,#ff6b35)", color: "#fff" }} onClick={() => onChange(item.id, 1)}>+</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ===================== CHECKOUT MODAL =====================
function CheckoutModal({ shop, cart, total, onChange, onClose, onOrder }) {
  const [name, setName] = useState("");
  const [table, setTable] = useState("");
  const [method, setMethod] = useState("cash");
  const [step, setStep] = useState(1); // 1 = review, 2 = payment confirm

  const valid = name.trim().length > 0;

  const handlePay = () => {
    if (!valid) return;
    if (method === "qris") { setStep(2); return; }
    onOrder({ name, table, method });
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-sheet">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ fontWeight: 800, fontSize: 20 }}>{step === 1 ? "🛒 Keranjang" : "💳 Bayar QRIS"}</div>
          <button onClick={onClose} style={{ background: "#1e1e1e", border: "none", color: "#888", borderRadius: 10, width: 36, height: 36, cursor: "pointer", fontSize: 18 }}>×</button>
        </div>

        {step === 1 ? (
          <>
            {cart.map(item => (
              <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #1e1e1e" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: "#ff6b35" }}>{fmt(item.price)} × {item.qty}</div>
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <button className="qty-btn" style={{ background: "#1e1e1e", color: "#ff3c5f" }} onClick={() => onChange(item.id, -1)}>−</button>
                  <span style={{ fontWeight: 700 }}>{item.qty}</span>
                  <button className="qty-btn" style={{ background: "#222", color: "#fff" }} onClick={() => onChange(item.id, 1)}>+</button>
                  <span style={{ fontWeight: 700, fontSize: 14, marginLeft: 8 }}>{fmt(item.price * item.qty)}</span>
                </div>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 0", fontWeight: 800, fontSize: 17, borderTop: "2px solid #1e1e1e", marginTop: 4 }}>
              <span>Total</span><span style={{ color: "#ff3c5f" }}>{fmt(total)}</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
              <input className="input-field" placeholder="Nama pemesan *" value={name} onChange={e => setName(e.target.value)} />
              <input className="input-field" placeholder="Nomor meja (opsional)" value={table} onChange={e => setTable(e.target.value)} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {["cash", "qris"].map(m => (
                  <button key={m} onClick={() => setMethod(m)} style={{ padding: "12px", borderRadius: 12, border: `2px solid ${method === m ? "#ff3c5f" : "#2a2a2a"}`, background: method === m ? "#ff3c5f11" : "#1a1a1a", color: method === m ? "#ff3c5f" : "#888", fontFamily: "'Syne',sans-serif", fontWeight: 700, cursor: "pointer", fontSize: 14, textTransform: "uppercase" }}>
                    {m === "cash" ? "💵 Cash" : "📱 QRIS"}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn-primary" style={{ width: "100%", padding: 16, fontSize: 16, opacity: valid ? 1 : .5 }} onClick={handlePay} disabled={!valid}>
              {method === "qris" ? "Lihat QRIS →" : "Pesan Sekarang 🎉"}
            </button>
          </>
        ) : (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 14, color: "#888", fontFamily: "'DM Sans',sans-serif", marginBottom: 16 }}>Scan QR berikut untuk membayar</div>
            {shop.qrisImg ? (
              <img src={shop.qrisImg} alt="QRIS" style={{ width: "100%", maxWidth: 280, borderRadius: 16, margin: "0 auto 16px", display: "block" }} />
            ) : (
              <div style={{ width: 200, height: 200, background: "#1e1e1e", borderRadius: 16, margin: "0 auto 16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#555", border: "2px dashed #333" }}>QR belum diatur<br/>hubungi penjual</div>
            )}
            <div style={{ fontWeight: 800, fontSize: 20, color: "#ff3c5f", marginBottom: 20 }}>{fmt(total)}</div>
            <button className="btn-primary" style={{ width: "100%", padding: 16, fontSize: 16 }} onClick={() => onOrder({ name, table, method: "qris" })}>
              Sudah Bayar ✓
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ===================== RATING MODAL =====================
function RatingModal({ orderId, onClose, onSubmit }) {
  const [food, setFood] = useState(0);
  const [service, setService] = useState(0);
  const [comment, setComment] = useState("");

  return (
    <div className="modal-overlay">
      <div className="modal-sheet" style={{ textAlign: "center" }}>
        <div style={{ fontSize: 40, marginBottom: 8 }}>🎉</div>
        <div style={{ fontWeight: 800, fontSize: 22, marginBottom: 4 }}>Pesanan Selesai!</div>
        <div style={{ color: "#888", fontFamily: "'DM Sans',sans-serif", fontSize: 14, marginBottom: 24 }}>Bagaimana pengalamanmu? Beri rating yuk!</div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>🍽️ Rating Makanan</div>
          <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
            {[1,2,3,4,5].map(s => <span key={s} className="star" style={{ color: s <= food ? "#ffd166" : "#333" }} onClick={() => setFood(s)}>★</span>)}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>👨‍🍳 Rating Pelayanan</div>
          <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
            {[1,2,3,4,5].map(s => <span key={s} className="star" style={{ color: s <= service ? "#ffd166" : "#333" }} onClick={() => setService(s)}>★</span>)}
          </div>
        </div>

        <textarea className="input-field" placeholder="Ceritakan pengalamanmu... (opsional)" value={comment} onChange={e => setComment(e.target.value)} style={{ height: 80, resize: "none", marginBottom: 16 }} />

        <button className="btn-primary" style={{ width: "100%", padding: 16, fontSize: 15, opacity: food && service ? 1 : .5 }} disabled={!food || !service}
          onClick={() => onSubmit({ id: genId(), orderId, food, service, comment, date: new Date().toISOString() })}>
          Kirim Rating 💖
        </button>
        <button onClick={onClose} style={{ marginTop: 10, background: "none", border: "none", color: "#555", cursor: "pointer", fontSize: 14 }}>Lewati</button>
      </div>
    </div>
  );
}

// ===================== LOGIN PAGE =====================
function LoginPage({ creds, onLogin, onBack }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handle = () => {
    if (email === creds.email && password === creds.password) { onLogin(); }
    else setError("Email atau password salah!");
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Syne', sans-serif", padding: 20 }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap'); * { box-sizing:border-box; } .input-field { background: #1e1e1e; border: 1.5px solid #2a2a2a; border-radius: 12px; padding: 14px 16px; color: #f0f0f0; font-family: 'DM Sans', sans-serif; font-size: 15px; width: 100%; outline: none; transition: border-color .2s; } .input-field:focus { border-color: #ff3c5f; } .btn-primary { background: linear-gradient(135deg, #ff3c5f, #ff6b35); border: none; color: #fff; font-family: 'Syne', sans-serif; font-weight: 700; cursor: pointer; border-radius: 12px; transition: all .2s; } .btn-primary:hover { filter: brightness(1.1); }`}</style>
      <div style={{ width: "100%", maxWidth: 400, background: "#111", borderRadius: 24, padding: 32, border: "1px solid #1e1e1e" }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: "#555", cursor: "pointer", fontSize: 13, marginBottom: 24 }}>← Kembali ke menu</button>
        <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>Masuk ke<br /><span style={{ color: "#ff3c5f" }}>Dashboard 🔐</span></div>
        <div style={{ color: "#555", fontSize: 14, fontFamily: "'DM Sans',sans-serif", marginBottom: 28 }}>Khusus untuk penjual</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input className="input-field" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
          <input className="input-field" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handle()} />
          {error && <div style={{ color: "#ff3c5f", fontSize: 13, fontFamily: "'DM Sans',sans-serif" }}>{error}</div>}
          <button className="btn-primary" style={{ padding: 16, fontSize: 15, marginTop: 4 }} onClick={handle}>Masuk</button>
        </div>
      </div>
    </div>
  );
}

// ===================== SELLER DASHBOARD =====================
function SellerDashboard({ menu, setMenu, orders, updateOrder, shop, setShop, creds, setCreds, onLogout, ratings }) {
  const [tab, setTab] = useState("orders"); // orders | menu | shop | account
  const [toast, setToast] = useState(null);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 2500); };

  const pendingCount = orders.filter(o => o.status === "pending").length;

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0a", color: "#f0f0f0", fontFamily: "'Syne', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: #ff3c5f; border-radius: 4px; }
        .btn-primary { background: linear-gradient(135deg, #ff3c5f, #ff6b35); border: none; color: #fff; font-family: 'Syne', sans-serif; font-weight: 700; cursor: pointer; border-radius: 12px; transition: all .2s; }
        .btn-primary:hover { filter: brightness(1.1); }
        .btn-ghost { background: transparent; border: 1.5px solid #2a2a2a; color: #f0f0f0; font-family: 'Syne', sans-serif; cursor: pointer; border-radius: 12px; transition: all .2s; }
        .btn-ghost:hover { border-color: #ff3c5f; }
        .input-field { background: #1e1e1e; border: 1.5px solid #2a2a2a; border-radius: 12px; padding: 12px 16px; color: #f0f0f0; font-family: 'DM Sans', sans-serif; font-size: 15px; width: 100%; outline: none; transition: border-color .2s; }
        .input-field:focus { border-color: #ff3c5f; }
        .card { background: #111; border-radius: 16px; border: 1px solid #1a1a1a; padding: 16px; }
        .tab-btn { background: none; border: none; cursor: pointer; font-family: 'Syne', sans-serif; font-weight: 600; font-size: 12px; display: flex; flex-direction: column; align-items: center; gap: 4px; transition: color .2s; padding: 8px 12px; }
        .toast { position: fixed; bottom: 100px; left: 50%; transform: translateX(-50%); background: #1e1e1e; border: 1px solid #ff3c5f55; padding: 12px 24px; border-radius: 40px; font-size: 14px; font-weight: 600; color: #fff; z-index: 999; white-space: nowrap; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.8); backdrop-filter: blur(8px); z-index: 100; display: flex; align-items: flex-end; justify-content: center; }
        .modal-sheet { background: #141414; border-radius: 24px 24px 0 0; width: 100%; max-width: 540px; padding: 24px; max-height: 90vh; overflow-y: auto; animation: slideUp .3s cubic-bezier(.16,1,.3,1); }
        @keyframes slideUp { from { transform: translateY(60px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .danger-btn { background: #2a0a0f; border: 1px solid #ff3c5f44; color: #ff3c5f; font-family: 'Syne', sans-serif; font-weight: 700; cursor: pointer; border-radius: 10px; transition: all .2s; }
        .danger-btn:hover { background: #ff3c5f22; }
      `}</style>

      {/* HEADER */}
      <header style={{ padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #1a1a1a", position: "sticky", top: 0, background: "rgba(10,10,10,.95)", backdropFilter: "blur(12px)", zIndex: 40 }}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>Dashboard <span style={{ color: "#ff3c5f" }}>Penjual</span></div>
        <button className="btn-ghost" style={{ padding: "8px 14px", fontSize: 12 }} onClick={onLogout}>Keluar</button>
      </header>

      {/* CONTENT */}
      <div style={{ padding: "20px 20px 100px" }}>
        {tab === "orders" && <OrdersTab orders={orders} updateOrder={updateOrder} ratings={ratings} showToast={showToast} />}
        {tab === "menu" && <MenuTab menu={menu} setMenu={setMenu} showToast={showToast} />}
        {tab === "shop" && <ShopTab shop={shop} setShop={setShop} showToast={showToast} />}
        {tab === "account" && <AccountTab creds={creds} setCreds={setCreds} showToast={showToast} />}
      </div>

      {/* BOTTOM NAV */}
      <nav style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#0d0d0d", borderTop: "1px solid #1a1a1a", display: "flex", justifyContent: "space-around", padding: "8px 0 20px", zIndex: 40 }}>
        {[
          { id: "orders", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2", label: "Pesanan", badge: pendingCount },
          { id: "menu", icon: "M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4", label: "Menu" },
          { id: "shop", icon: "M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4", label: "Lapak" },
          { id: "account", icon: "M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0m6 2a9 9 0 11-18 0 9 9 0 0118 0z", label: "Akun" },
        ].map(t => (
          <button key={t.id} className="tab-btn" style={{ color: tab === t.id ? "#ff3c5f" : "#555", position: "relative" }} onClick={() => setTab(t.id)}>
            <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={t.icon} /></svg>
            {t.badge > 0 && <div style={{ position: "absolute", top: 4, right: 8, width: 16, height: 16, background: "#ff3c5f", borderRadius: "50%", fontSize: 10, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>{t.badge}</div>}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

// ===================== ORDERS TAB =====================
function OrdersTab({ orders, updateOrder, ratings, showToast }) {
  const [filter, setFilter] = useState("pending");

  const filtered = orders.filter(o => filter === "all" ? true : o.status === filter);
  const stats = { pending: orders.filter(o => o.status === "pending").length, processing: orders.filter(o => o.status === "processing").length, done: orders.filter(o => o.status === "done").length };

  const avgFood = ratings.length ? (ratings.reduce((s,r) => s + r.food, 0) / ratings.length).toFixed(1) : "-";
  const avgService = ratings.length ? (ratings.reduce((s,r) => s + r.service, 0) / ratings.length).toFixed(1) : "-";

  return (
    <div>
      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
        {[["⏳", "Pending", stats.pending, "#ff6b35"], ["👨‍🍳", "Proses", stats.processing, "#ffd166"], ["✅", "Selesai", stats.done, "#06d6a0"]].map(([ic,lb,val,col]) => (
          <div key={lb} style={{ background: "#111", borderRadius: 14, padding: "14px 12px", textAlign: "center", border: "1px solid #1a1a1a" }}>
            <div style={{ fontSize: 22 }}>{ic}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: col }}>{val}</div>
            <div style={{ fontSize: 11, color: "#555" }}>{lb}</div>
          </div>
        ))}
      </div>

      {/* Rating summary */}
      {ratings.length > 0 && (
        <div style={{ background: "#111", borderRadius: 14, padding: 14, marginBottom: 20, border: "1px solid #1a1a1a", display: "flex", gap: 16, alignItems: "center" }}>
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#ffd166" }}>★ {avgFood}</div>
            <div style={{ fontSize: 11, color: "#555" }}>Makanan</div>
          </div>
          <div style={{ width: 1, height: 40, background: "#1e1e1e" }} />
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#ffd166" }}>★ {avgService}</div>
            <div style={{ fontSize: 11, color: "#555" }}>Pelayanan</div>
          </div>
          <div style={{ width: 1, height: 40, background: "#1e1e1e" }} />
          <div style={{ flex: 1, textAlign: "center" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: "#aaa" }}>{ratings.length}</div>
            <div style={{ fontSize: 11, color: "#555" }}>Ulasan</div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
        {[["pending","⏳ Pending"],["processing","👨‍🍳 Proses"],["done","✅ Selesai"],["all","Semua"]].map(([v,l]) => (
          <button key={v} onClick={() => setFilter(v)} style={{ padding: "7px 14px", borderRadius: 20, border: "none", cursor: "pointer", fontFamily: "'Syne',sans-serif", fontWeight: 600, fontSize: 12, whiteSpace: "nowrap", background: filter === v ? "linear-gradient(135deg,#ff3c5f,#ff6b35)" : "#1a1a1a", color: filter === v ? "#fff" : "#888" }}>
            {l}
          </button>
        ))}
      </div>

      {filtered.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: "#444", fontFamily: "'DM Sans',sans-serif" }}>Tidak ada pesanan 📭</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {filtered.map(order => {
          const rating = ratings.find(r => r.orderId === order.id);
          return (
            <div key={order.id} style={{ background: "#111", borderRadius: 16, padding: 16, border: "1px solid #1a1a1a" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{order.name}</div>
                  {order.table && <div style={{ fontSize: 12, color: "#888" }}>Meja {order.table}</div>}
                  <div style={{ fontSize: 11, color: "#555", marginTop: 2 }}>{new Date(order.createdAt).toLocaleString("id-ID")}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontWeight: 800, color: "#ff6b35" }}>{fmt(order.total)}</div>
                  <div style={{ fontSize: 11, color: "#888", textTransform: "uppercase" }}>{order.method}</div>
                </div>
              </div>
              <div style={{ fontSize: 13, color: "#aaa", fontFamily: "'DM Sans',sans-serif", marginBottom: 12 }}>
                {order.items.map(i => `${i.name} ×${i.qty}`).join(", ")}
              </div>
              {rating && (
                <div style={{ background: "#1a1a1a", borderRadius: 10, padding: "8px 12px", marginBottom: 10, fontSize: 12, color: "#aaa" }}>
                  ★ Makanan: {rating.food} | Pelayanan: {rating.service} {rating.comment && `— "${rating.comment}"`}
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                {order.status === "pending" && (
                  <button className="btn-primary" style={{ flex: 1, padding: "10px", fontSize: 13 }} onClick={() => { updateOrder(order.id, { status: "processing" }); showToast("Pesanan diproses! 👨‍🍳"); }}>
                    Proses Pesanan
                  </button>
                )}
                {order.status === "processing" && (
                  <button className="btn-primary" style={{ flex: 1, padding: "10px", fontSize: 13, background: "linear-gradient(135deg,#06d6a0,#0db88b)" }} onClick={() => { updateOrder(order.id, { status: "done" }); showToast("Pesanan selesai! ✅"); }}>
                    Tandai Selesai
                  </button>
                )}
                {order.status === "done" && <div style={{ fontSize: 12, color: "#06d6a0", fontWeight: 700 }}>✅ Selesai</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===================== MENU TAB =====================
function MenuTab({ menu, setMenu, showToast }) {
  const [editing, setEditing] = useState(null); // null | "new" | item
  const [form, setForm] = useState({});

  const openNew = () => { setForm({ name: "", price: "", category: "Makanan", desc: "", img: null, available: true, weeklyFav: false }); setEditing("new"); };
  const openEdit = (item) => { setForm({ ...item, price: item.price.toString() }); setEditing(item); };

  const handleSave = () => {
    if (!form.name || !form.price) return;
    const item = { ...form, price: parseInt(form.price), id: editing === "new" ? genId() : form.id };
    if (editing === "new") setMenu(prev => [...prev, item]);
    else setMenu(prev => prev.map(m => m.id === item.id ? item : m));
    setEditing(null);
    showToast(editing === "new" ? "Menu ditambahkan! 🍽️" : "Menu diperbarui! ✅");
  };

  const handleDelete = (id) => {
    setMenu(prev => prev.filter(m => m.id !== id));
    showToast("Menu dihapus (rating tetap tersimpan)");
  };

  const handleImg = async (e) => {
    const file = e.target.files[0];
    if (file) { const b64 = await toBase64(file); setForm(f => ({ ...f, img: b64 })); }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ fontWeight: 800, fontSize: 20 }}>Menu ({menu.length})</div>
        <button className="btn-primary" style={{ padding: "10px 18px", fontSize: 13 }} onClick={openNew}>+ Tambah</button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {menu.map(item => (
          <div key={item.id} style={{ background: "#111", borderRadius: 14, border: "1px solid #1a1a1a", overflow: "hidden", display: "flex", alignItems: "stretch" }}>
            <div style={{ width: 80, background: item.img ? `url(${item.img}) center/cover` : "#1a1a1a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
              {!item.img && "🍽️"}
            </div>
            <div style={{ flex: 1, padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{item.name} {item.weeklyFav && "⭐"}</div>
                  <div style={{ fontSize: 13, color: "#ff6b35", fontWeight: 700 }}>{fmt(item.price)}</div>
                  <div style={{ fontSize: 11, color: item.available ? "#06d6a0" : "#ff3c5f", marginTop: 2 }}>{item.available ? "Tersedia" : "Habis"}</div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="btn-ghost" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => openEdit(item)}>Edit</button>
                  <button className="danger-btn" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => handleDelete(item.id)}>Hapus</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {editing !== null && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditing(null)}>
          <div className="modal-sheet">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{editing === "new" ? "Tambah Menu" : "Edit Menu"}</div>
              <button onClick={() => setEditing(null)} style={{ background: "#1e1e1e", border: "none", color: "#888", borderRadius: 10, width: 36, height: 36, cursor: "pointer", fontSize: 18 }}>×</button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input className="input-field" placeholder="Nama menu *" value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              <input className="input-field" type="number" placeholder="Harga (Rp) *" value={form.price || ""} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
              <select className="input-field" value={form.category || "Makanan"} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                {["Makanan", "Minuman", "Snack", "Paket", "Lainnya"].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <textarea className="input-field" placeholder="Deskripsi menu" value={form.desc || ""} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} style={{ height: 70, resize: "none" }} />

              {/* Image upload */}
              <div>
                <div style={{ fontSize: 13, color: "#888", marginBottom: 6 }}>Foto Menu</div>
                {form.img && <img src={form.img} alt="preview" style={{ width: "100%", height: 140, objectFit: "cover", borderRadius: 10, marginBottom: 8 }} />}
                <label style={{ display: "block", background: "#1e1e1e", border: "1.5px dashed #333", borderRadius: 12, padding: "14px", textAlign: "center", cursor: "pointer", fontSize: 13, color: "#666" }}>
                  📷 Upload foto
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleImg} />
                </label>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
                  <input type="checkbox" checked={form.available} onChange={e => setForm(f => ({ ...f, available: e.target.checked }))} />
                  Tersedia
                </label>
                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 14 }}>
                  <input type="checkbox" checked={form.weeklyFav} onChange={e => setForm(f => ({ ...f, weeklyFav: e.target.checked }))} />
                  ⭐ Favorit Minggu
                </label>
              </div>

              <button className="btn-primary" style={{ padding: 16, fontSize: 15, marginTop: 4 }} onClick={handleSave}>Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ===================== SHOP TAB =====================
function ShopTab({ shop, setShop, showToast }) {
  const [form, setForm] = useState({ ...shop });

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (file) { const b64 = await toBase64(file); setForm(f => ({ ...f, logo: b64 })); }
  };

  const handleQrisUpload = async (e) => {
    const file = e.target.files[0];
    if (file) { const b64 = await toBase64(file); setForm(f => ({ ...f, qrisImg: b64 })); }
  };

  const handleSave = () => { setShop(form); showToast("Detail lapak disimpan! ✅"); };

  return (
    <div>
      <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 20 }}>Detail Lapak</div>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Logo */}
        <div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 6 }}>Logo (PNG transparan)</div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            {form.logo ? <img src={form.logo} alt="logo" style={{ height: 60, objectFit: "contain", background: "#1a1a1a", borderRadius: 10, padding: 4 }} /> : <div style={{ width: 60, height: 60, background: "#1a1a1a", borderRadius: 10 }} />}
            <label style={{ cursor: "pointer", background: "#1e1e1e", border: "1.5px dashed #333", borderRadius: 10, padding: "10px 16px", fontSize: 13, color: "#666" }}>
              Upload Logo
              <input type="file" accept="image/png,image/*" style={{ display: "none" }} onChange={handleLogoUpload} />
            </label>
          </div>
        </div>

        <input className="input-field" placeholder="Nama Lapak" value={form.name || ""} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
        <input className="input-field" placeholder="Alamat" value={form.address || ""} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
        <input className="input-field" placeholder="No. HP / WhatsApp" value={form.phone || ""} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
        <input className="input-field" placeholder="Jam Buka - Tutup (cth: 08:00 - 22:00)" value={form.hours || ""} onChange={e => setForm(f => ({ ...f, hours: e.target.value }))} />
        <input className="input-field" placeholder="Instagram (cth: @lapak.keren)" value={form.ig || ""} onChange={e => setForm(f => ({ ...f, ig: e.target.value }))} />
        <input className="input-field" placeholder="TikTok (cth: @lapak.keren)" value={form.tiktok || ""} onChange={e => setForm(f => ({ ...f, tiktok: e.target.value }))} />

        {/* QRIS */}
        <div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 6 }}>Gambar QRIS</div>
          {form.qrisImg && <img src={form.qrisImg} alt="qris" style={{ width: "100%", maxWidth: 200, borderRadius: 10, marginBottom: 8, display: "block" }} />}
          <label style={{ display: "block", background: "#1e1e1e", border: "1.5px dashed #333", borderRadius: 12, padding: "14px", textAlign: "center", cursor: "pointer", fontSize: 13, color: "#666" }}>
            📱 Upload Gambar QRIS
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleQrisUpload} />
          </label>
        </div>

        <button className="btn-primary" style={{ padding: 16, fontSize: 15 }} onClick={handleSave}>Simpan Perubahan ✅</button>
      </div>
    </div>
  );
}

// ===================== ACCOUNT TAB =====================
function AccountTab({ creds, setCreds, showToast }) {
  const [emailForm, setEmailForm] = useState(creds.email);
  const [passForm, setPassForm] = useState("");
  const [verify, setVerify] = useState("");
  const [verifyCode, setVerifyCode] = useState(null);
  const [verifyInput, setVerifyInput] = useState("");
  const [step, setStep] = useState(1); // 1 = form, 2 = verify
  const [changingType, setChangingType] = useState(null);

  const generateCode = () => Math.floor(100000 + Math.random() * 900000).toString();

  const requestChange = (type) => {
    const code = generateCode();
    setVerifyCode(code);
    setChangingType(type);
    setStep(2);
    showToast(`Kode verifikasi: ${code} (simulasi email)`);
  };

  const confirmChange = () => {
    if (verifyInput === verifyCode) {
      if (changingType === "email") setCreds(c => ({ ...c, email: emailForm }));
      if (changingType === "password") setCreds(c => ({ ...c, password: passForm }));
      setStep(1); setVerifyCode(null); setVerifyInput(""); setPassForm("");
      showToast(changingType === "email" ? "Email berhasil diubah! ✅" : "Password berhasil diubah! ✅");
    } else {
      showToast("Kode verifikasi salah! ❌");
    }
  };

  return (
    <div>
      <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 20 }}>Pengaturan Akun</div>

      <div style={{ background: "#111", borderRadius: 16, padding: 16, marginBottom: 16, border: "1px solid #1a1a1a" }}>
        <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>Email saat ini</div>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12 }}>{creds.email}</div>
        <div style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>Password</div>
        <div style={{ fontWeight: 700, fontSize: 16 }}>{"•".repeat(creds.password.length)}</div>
      </div>

      {step === 1 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <div style={{ fontSize: 13, color: "#888", marginBottom: 6 }}>Ganti Email</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input-field" type="email" placeholder="Email baru" value={emailForm} onChange={e => setEmailForm(e.target.value)} />
              <button className="btn-primary" style={{ padding: "12px 14px", fontSize: 13, whiteSpace: "nowrap" }} onClick={() => requestChange("email")}>Ganti</button>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 13, color: "#888", marginBottom: 6 }}>Ganti Password</div>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="input-field" type="password" placeholder="Password baru" value={passForm} onChange={e => setPassForm(e.target.value)} />
              <button className="btn-primary" style={{ padding: "12px 14px", fontSize: 13, whiteSpace: "nowrap" }} onClick={() => passForm && requestChange("password")}>Ganti</button>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ background: "#111", borderRadius: 16, padding: 20, border: "1px solid #ff3c5f44" }}>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>🔐 Verifikasi Email</div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16, fontFamily: "'DM Sans',sans-serif" }}>
            Kode verifikasi telah dikirim ke <strong>{creds.email}</strong><br />
            <span style={{ color: "#ff6b35", fontSize: 12 }}>(Simulasi: kode muncul di notifikasi)</span>
          </div>
          <input className="input-field" placeholder="Masukkan kode 6 digit" value={verifyInput} onChange={e => setVerifyInput(e.target.value)} style={{ marginBottom: 12 }} />
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" style={{ flex: 1, padding: 14, fontSize: 14 }} onClick={confirmChange}>Konfirmasi</button>
            <button className="btn-ghost" style={{ padding: "14px 20px", fontSize: 14 }} onClick={() => { setStep(1); setVerifyCode(null); setVerifyInput(""); }}>Batal</button>
          </div>
        </div>
      )}
    </div>
  );
}
