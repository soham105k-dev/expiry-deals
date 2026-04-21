# Expiry Deals — Web Platform MVP
### Complete Setup, Integration & Continuation Guide

---

## 📌 READ THIS FIRST

| Member | Work Done | Status |
|--------|-----------|--------|
| Member 1 | Backend API (Node.js + Express + Supabase) | ⏳ Not Started |
| Member 2 | Frontend (React) — Buyer Marketplace | ⏳ Not Started |
| Member 3 | Frontend (React) — Seller Dashboard | ⏳ Not Started |
| Member 4 | Deployment (Render / Vercel / Supabase Cloud) | ⏳ Not Started |

> **Core idea:** Sellers list near-expiry packaged food items. The system auto-calculates discounts based on days until expiry using a tiered model. Buyers browse deals sorted by urgency and discount.

---

## 📐 DISCOUNT TIER LOGIC (EVERYONE MUST KNOW THIS)

This is the core business rule. All members must understand it.

| Days Until Expiry | Discount Applied | Urgency Label | UI Color |
|-------------------|-----------------|---------------|----------|
| 1–2 days | 50–60% off | Flash Deal | Red |
| 3–5 days | 25–35% off | Good Deal | Amber |
| 6–10 days | 10–20% off | Stock Up | Green |
| 11+ days | 0% (not listed) | — | — |

**Formula (used in both backend and frontend):**
```
daysLeft = Math.ceil((expiryDate - today) / 86400000)

if (daysLeft <= 2)       discount = 60
else if (daysLeft <= 5)  discount = 35
else if (daysLeft <= 10) discount = 20
else                     discount = 0

discountedPrice = originalPrice * (1 - discount / 100)
```

---

## 🗂️ EXACT FOLDER STRUCTURE

```
expiry-deals/
│
├── .gitignore                              ⏳ Member 1 creates
├── .env.example                            ⏳ Member 1 creates
├── README.md                               ⏳ Member 1 creates
│
├── backend/                                ⏳ Member 1 builds this
│   ├── config/
│   │   └── supabase.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── orders.js
│   │   └── sellers.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorHandler.js
│   ├── controllers/
│   │   ├── productController.js
│   │   ├── orderController.js
│   │   └── sellerController.js
│   ├── utils/
│   │   ├── discountEngine.js
│   │   └── imageUpload.js
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/                               ⏳ Members 2 & 3 build this
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── ProductCard.jsx
│       │   ├── DiscountBadge.jsx
│       │   └── ExpiryBar.jsx
│       ├── pages/
│       │   ├── buyer/
│       │   │   ├── Marketplace.jsx         ← Member 2
│       │   │   ├── ProductDetail.jsx       ← Member 2
│       │   │   ├── Cart.jsx                ← Member 2
│       │   │   └── OrderConfirm.jsx        ← Member 2
│       │   ├── seller/
│       │   │   ├── SellerDashboard.jsx     ← Member 3
│       │   │   ├── ListProduct.jsx         ← Member 3
│       │   │   ├── ManageInventory.jsx     ← Member 3
│       │   │   └── SellerOrders.jsx        ← Member 3
│       │   ├── Login.jsx
│       │   └── Register.jsx
│       ├── services/
│       │   ├── supabase.js
│       │   └── api.js
│       ├── hooks/
│       │   ├── useAuth.js
│       │   └── useCart.js
│       ├── utils/
│       │   └── discountEngine.js
│       ├── App.jsx
│       └── index.js
│       ├── package.json
│       └── .env.local
```

---

## 🗄️ DATABASE SCHEMA (Supabase — PostgreSQL)

Run these SQL statements in the Supabase SQL Editor in this exact order.

### Table 1 — users (managed by Supabase Auth, extend with profile)

```sql
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role TEXT CHECK (role IN ('buyer', 'seller')) NOT NULL DEFAULT 'buyer',
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);
```

### Table 2 — products

```sql
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT CHECK (category IN ('dairy','bakery','snacks','beverages','frozen','produce','other')) NOT NULL,
  original_price NUMERIC(10, 2) NOT NULL,
  expiry_date DATE NOT NULL,
  quantity_available INTEGER NOT NULL DEFAULT 1,
  image_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active products"
  ON products FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Sellers can insert own products"
  ON products FOR INSERT WITH CHECK (auth.uid() = seller_id);

CREATE POLICY "Sellers can update own products"
  ON products FOR UPDATE USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can delete own products"
  ON products FOR DELETE USING (auth.uid() = seller_id);
```

### Table 3 — orders

```sql
CREATE TABLE orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  buyer_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL NOT NULL,
  seller_id UUID REFERENCES profiles(id) ON DELETE SET NULL NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  original_price NUMERIC(10, 2) NOT NULL,
  discount_percent INTEGER NOT NULL,
  discounted_price NUMERIC(10, 2) NOT NULL,
  total_amount NUMERIC(10, 2) NOT NULL,
  days_until_expiry INTEGER NOT NULL,
  status TEXT CHECK (status IN ('pending','confirmed','picked_up','cancelled')) DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Buyers can view own orders"
  ON orders FOR SELECT USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers can view orders for their products"
  ON orders FOR SELECT USING (auth.uid() = seller_id);

CREATE POLICY "Authenticated users can create orders"
  ON orders FOR INSERT WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Sellers can update order status"
  ON orders FOR UPDATE USING (auth.uid() = seller_id);
```

### Table 4 — Supabase Storage bucket for product images

```sql
-- Run in Supabase Dashboard → Storage → New Bucket
-- Name: product-images
-- Public: TRUE
```

---

## 🟢 SECTION 1 — BACKEND (Member 1)

### What is it?
Node.js + Express API server running on port `3001`. It handles auth verification, product CRUD, order management, and applies the discount engine logic. It uses Supabase as the database and storage layer.

### Prerequisites

```bash
node --version   # v20.x.x or higher
npm --version    # 10.x.x or higher
```

### Step 1 — Setup

```bash
mkdir expiry-deals
cd expiry-deals
mkdir backend
cd backend
npm init -y
```

### Step 2 — Install All Dependencies

```bash
npm install express cors dotenv multer axios
npm install @supabase/supabase-js
npm install morgan helmet uuid
npm install --save-dev nodemon
```

### Step 3 — Update package.json scripts

```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  }
}
```

### Step 4 — Create Folder Structure

```bash
mkdir config routes middleware controllers utils
```

### Step 5 — Create ALL Files

---

#### FILE: `backend/.env`

```env
PORT=3001
FRONTEND_URL=http://localhost:3000
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
```

---

#### FILE: `backend/config/supabase.js`

```javascript
const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = supabase;
```

---

#### FILE: `backend/utils/discountEngine.js`

```javascript
const calculateDiscount = (expiryDateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr);
  const daysLeft = Math.ceil((expiry - today) / 86400000);

  let discountPercent = 0;
  let tier = null;
  let urgencyLabel = null;

  if (daysLeft <= 0) {
    return { daysLeft, discountPercent: 0, tier: "expired", urgencyLabel: "Expired", listable: false };
  } else if (daysLeft <= 2) {
    discountPercent = 60;
    tier = "hot";
    urgencyLabel = "Flash Deal";
  } else if (daysLeft <= 5) {
    discountPercent = 35;
    tier = "warm";
    urgencyLabel = "Good Deal";
  } else if (daysLeft <= 10) {
    discountPercent = 20;
    tier = "safe";
    urgencyLabel = "Stock Up";
  } else {
    return { daysLeft, discountPercent: 0, tier: "none", urgencyLabel: "Not Eligible", listable: false };
  }

  return { daysLeft, discountPercent, tier, urgencyLabel, listable: true };
};

const applyDiscount = (originalPrice, discountPercent) => {
  return parseFloat((originalPrice * (1 - discountPercent / 100)).toFixed(2));
};

module.exports = { calculateDiscount, applyDiscount };
```

---

#### FILE: `backend/utils/imageUpload.js`

```javascript
const supabase = require("../config/supabase");
const { v4: uuidv4 } = require("uuid");

const uploadProductImage = async (buffer, mimetype, sellerId) => {
  const ext = mimetype === "image/png" ? "png" : "jpg";
  const fileName = `${sellerId}/${uuidv4()}.${ext}`;

  const { data, error } = await supabase.storage
    .from("product-images")
    .upload(fileName, buffer, { contentType: mimetype, upsert: false });

  if (error) throw new Error(`Image upload failed: ${error.message}`);

  const { data: urlData } = supabase.storage
    .from("product-images")
    .getPublicUrl(fileName);

  return urlData.publicUrl;
};

module.exports = { uploadProductImage };
```

---

#### FILE: `backend/middleware/authMiddleware.js`

```javascript
const supabase = require("../config/supabase");

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: No token provided" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      return res.status(401).json({ error: "Unauthorized: Invalid token" });
    }
    req.user = { id: user.id, email: user.email };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Unauthorized: Token verification failed" });
  }
};

module.exports = { authMiddleware };
```

---

#### FILE: `backend/middleware/errorHandler.js`

```javascript
const errorHandler = (err, req, res, next) => {
  console.error("Error:", err.message);
  res.status(err.status || 500).json({
    error: err.message || "Internal Server Error",
  });
};

module.exports = { errorHandler };
```

---

#### FILE: `backend/controllers/productController.js`

```javascript
const supabase = require("../config/supabase");
const { calculateDiscount, applyDiscount } = require("../utils/discountEngine");
const { uploadProductImage } = require("../utils/imageUpload");

const enrichProduct = (product) => {
  const discount = calculateDiscount(product.expiry_date);
  return {
    ...product,
    days_until_expiry: discount.daysLeft,
    discount_percent: discount.discountPercent,
    discounted_price: applyDiscount(product.original_price, discount.discountPercent),
    tier: discount.tier,
    urgency_label: discount.urgencyLabel,
  };
};

exports.getProducts = async (req, res) => {
  try {
    const { category, sort } = req.query;

    let query = supabase
      .from("products")
      .select(`*, profiles(full_name, phone, address)`)
      .eq("is_active", true)
      .gt("quantity_available", 0);

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    let enriched = data
      .map(enrichProduct)
      .filter((p) => p.listable !== false && p.days_until_expiry > 0);

    if (sort === "discount") {
      enriched.sort((a, b) => b.discount_percent - a.discount_percent);
    } else if (sort === "expiry") {
      enriched.sort((a, b) => a.days_until_expiry - b.days_until_expiry);
    } else if (sort === "price_asc") {
      enriched.sort((a, b) => a.discounted_price - b.discounted_price);
    }

    res.json({ products: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getProduct = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select(`*, profiles(full_name, phone, address)`)
      .eq("id", req.params.id)
      .single();

    if (error) return res.status(404).json({ error: "Product not found" });
    res.json({ product: enrichProduct(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const { name, description, category, original_price, expiry_date, quantity_available } = req.body;

    if (!name || !category || !original_price || !expiry_date || !quantity_available) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const discountInfo = calculateDiscount(expiry_date);
    if (!discountInfo.listable) {
      return res.status(400).json({ error: `Product with expiry in ${discountInfo.daysLeft} days is not eligible for listing. Must expire within 10 days.` });
    }

    let image_url = null;
    if (req.file) {
      image_url = await uploadProductImage(req.file.buffer, req.file.mimetype, req.user.id);
    }

    const { data, error } = await supabase
      .from("products")
      .insert([{
        seller_id: req.user.id,
        name,
        description,
        category,
        original_price: parseFloat(original_price),
        expiry_date,
        quantity_available: parseInt(quantity_available),
        image_url,
      }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.status(201).json({ product: enrichProduct(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { name, description, quantity_available, is_active } = req.body;

    const { data, error } = await supabase
      .from("products")
      .update({ name, description, quantity_available, is_active, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.json({ product: enrichProduct(data) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id);

    if (error) throw new Error(error.message);
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSellerProducts = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("seller_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ products: data.map(enrichProduct) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
```

---

#### FILE: `backend/controllers/orderController.js`

```javascript
const supabase = require("../config/supabase");
const { calculateDiscount, applyDiscount } = require("../utils/discountEngine");

exports.createOrder = async (req, res) => {
  try {
    const { product_id, quantity } = req.body;

    if (!product_id || !quantity || quantity < 1) {
      return res.status(400).json({ error: "product_id and quantity are required" });
    }

    const { data: product, error: prodError } = await supabase
      .from("products")
      .select("*")
      .eq("id", product_id)
      .eq("is_active", true)
      .single();

    if (prodError || !product) {
      return res.status(404).json({ error: "Product not found or no longer available" });
    }

    if (product.quantity_available < quantity) {
      return res.status(400).json({ error: `Only ${product.quantity_available} units available` });
    }

    const discountInfo = calculateDiscount(product.expiry_date);
    if (!discountInfo.listable) {
      return res.status(400).json({ error: "Product is no longer eligible for purchase" });
    }

    const discountedPrice = applyDiscount(product.original_price, discountInfo.discountPercent);
    const totalAmount = parseFloat((discountedPrice * quantity).toFixed(2));

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert([{
        buyer_id: req.user.id,
        product_id,
        seller_id: product.seller_id,
        quantity,
        original_price: product.original_price,
        discount_percent: discountInfo.discountPercent,
        discounted_price: discountedPrice,
        total_amount: totalAmount,
        days_until_expiry: discountInfo.daysLeft,
        status: "pending",
      }])
      .select()
      .single();

    if (orderError) throw new Error(orderError.message);

    await supabase
      .from("products")
      .update({ quantity_available: product.quantity_available - quantity })
      .eq("id", product_id);

    res.status(201).json({ order });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBuyerOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select(`*, products(name, image_url, category), profiles!orders_seller_id_fkey(full_name, phone, address)`)
      .eq("buyer_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ orders: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getSellerOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("orders")
      .select(`*, products(name, image_url), profiles!orders_buyer_id_fkey(full_name, phone)`)
      .eq("seller_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    res.json({ orders: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["confirmed", "picked_up", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status. Must be: confirmed, picked_up, or cancelled" });
    }

    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", req.params.id)
      .eq("seller_id", req.user.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.json({ order: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
```

---

#### FILE: `backend/controllers/sellerController.js`

```javascript
const supabase = require("../config/supabase");

exports.getSellerProfile = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", req.user.id)
      .single();

    if (error) return res.status(404).json({ error: "Profile not found" });
    res.json({ profile: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateSellerProfile = async (req, res) => {
  try {
    const { full_name, phone, address } = req.body;

    const { data, error } = await supabase
      .from("profiles")
      .upsert({ id: req.user.id, full_name, phone, address, role: "seller" })
      .select()
      .single();

    if (error) throw new Error(error.message);
    res.json({ profile: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
```

---

#### FILE: `backend/routes/products.js`

```javascript
const express = require("express");
const router = express.Router();
const multer = require("multer");
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getSellerProducts,
} = require("../controllers/productController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files allowed"), false);
  },
});

router.get("/", getProducts);
router.get("/mine", getSellerProducts);
router.get("/:id", getProduct);
router.post("/", upload.single("image"), createProduct);
router.patch("/:id", updateProduct);
router.delete("/:id", deleteProduct);

module.exports = router;
```

---

#### FILE: `backend/routes/orders.js`

```javascript
const express = require("express");
const router = express.Router();
const {
  createOrder,
  getBuyerOrders,
  getSellerOrders,
  updateOrderStatus,
} = require("../controllers/orderController");

router.post("/", createOrder);
router.get("/buyer", getBuyerOrders);
router.get("/seller", getSellerOrders);
router.patch("/:id/status", updateOrderStatus);

module.exports = router;
```

---

#### FILE: `backend/routes/sellers.js`

```javascript
const express = require("express");
const router = express.Router();
const {
  getSellerProfile,
  updateSellerProfile,
} = require("../controllers/sellerController");

router.get("/profile", getSellerProfile);
router.post("/profile", updateSellerProfile);

module.exports = router;
```

---

#### FILE: `backend/routes/auth.js`

```javascript
const express = require("express");
const router = express.Router();
const supabase = require("../config/supabase");

router.post("/verify", async (req, res) => {
  const { token } = req.body;
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return res.status(401).json({ error: "Invalid token" });
    res.json({ id: user.id, email: user.email });
  } catch (err) {
    res.status(401).json({ error: "Verification failed" });
  }
});

module.exports = router;
```

---

#### FILE: `backend/server.js`

```javascript
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const sellerRoutes = require("./routes/sellers");
const { errorHandler } = require("./middleware/errorHandler");
const { authMiddleware } = require("./middleware/authMiddleware");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "expiry-deals-backend", timestamp: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", authMiddleware, productRoutes);
app.use("/api/orders", authMiddleware, orderRoutes);
app.use("/api/sellers", authMiddleware, sellerRoutes);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`✅ Expiry Deals backend running at http://localhost:${PORT}`);
});

module.exports = app;
```

---

### Step 6 — Backend API Reference

| Method | Endpoint | Auth? | Purpose |
|--------|----------|-------|---------|
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/verify` | No | Verify Supabase token |
| GET | `/api/products` | Yes | List all active products (with auto-discount applied) |
| GET | `/api/products/mine` | Yes | Seller's own product listings |
| GET | `/api/products/:id` | Yes | Get single product detail |
| POST | `/api/products` | Yes | Create new listing (multipart/form-data with optional image) |
| PATCH | `/api/products/:id` | Yes | Update listing |
| DELETE | `/api/products/:id` | Yes | Delete listing |
| POST | `/api/orders` | Yes | Place an order |
| GET | `/api/orders/buyer` | Yes | Buyer's order history |
| GET | `/api/orders/seller` | Yes | Seller's incoming orders |
| PATCH | `/api/orders/:id/status` | Yes | Update order status |
| GET | `/api/sellers/profile` | Yes | Get seller profile |
| POST | `/api/sellers/profile` | Yes | Create/update seller profile |

### Step 7 — Run the Backend

```bash
cd backend
npm run dev
```

Expected output:
```
✅ Expiry Deals backend running at http://localhost:3001
```

Test it:
```bash
curl http://localhost:3001/api/health
# Expected: {"status":"ok","service":"expiry-deals-backend","timestamp":"..."}
```

---

## ⚛️ SECTION 2 — FRONTEND BUYER SIDE (Member 2)

### What is it?
React pages for buyers: browse products by category, view discounts, add to cart, and place orders.

### Step 1 — Create React App

```bash
cd expiry-deals
npx create-react-app frontend
cd frontend
```

### Step 2 — Install Dependencies

```bash
npm install axios react-router-dom
npm install @supabase/supabase-js
npm install react-hot-toast lucide-react
```

### Step 3 — Create `.env.local`

```env
REACT_APP_SUPABASE_URL=https://your-project.supabase.co
REACT_APP_SUPABASE_ANON_KEY=your-anon-key
REACT_APP_BACKEND_URL=http://localhost:3001
```

### Step 4 — Create All Shared Files First

---

#### FILE: `frontend/src/services/supabase.js`

```javascript
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL,
  process.env.REACT_APP_SUPABASE_ANON_KEY
);

export const signInWithEmail = (email, password) =>
  supabase.auth.signInWithPassword({ email, password });

export const signUpWithEmail = (email, password) =>
  supabase.auth.signUp({ email, password });

export const signOut = () => supabase.auth.signOut();
```

---

#### FILE: `frontend/src/services/api.js`

```javascript
import axios from "axios";
import { supabase } from "./supabase";

const BASE_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:3001";

const apiClient = axios.create({ baseURL: BASE_URL });

apiClient.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export const getProducts = (params) =>
  apiClient.get("/api/products", { params });

export const getProduct = (id) =>
  apiClient.get(`/api/products/${id}`);

export const createProduct = (formData) =>
  apiClient.post("/api/products", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateProduct = (id, data) =>
  apiClient.patch(`/api/products/${id}`, data);

export const deleteProduct = (id) =>
  apiClient.delete(`/api/products/${id}`);

export const getSellerProducts = () =>
  apiClient.get("/api/products/mine");

export const createOrder = (payload) =>
  apiClient.post("/api/orders", payload);

export const getBuyerOrders = () =>
  apiClient.get("/api/orders/buyer");

export const getSellerOrders = () =>
  apiClient.get("/api/orders/seller");

export const updateOrderStatus = (id, status) =>
  apiClient.patch(`/api/orders/${id}/status`, { status });

export const getSellerProfile = () =>
  apiClient.get("/api/sellers/profile");

export const updateSellerProfile = (data) =>
  apiClient.post("/api/sellers/profile", data);
```

---

#### FILE: `frontend/src/hooks/useAuth.js`

```javascript
import { useState, useEffect } from "react";
import { supabase } from "../services/supabase";

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user || null);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user || null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return { user, loading };
};
```

---

#### FILE: `frontend/src/hooks/useCart.js`

```javascript
import { useState } from "react";

export const useCart = () => {
  const [cart, setCart] = useState([]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id
            ? { ...i, cartQty: Math.min(i.cartQty + 1, product.quantity_available) }
            : i
        );
      }
      return [...prev, { ...product, cartQty: 1 }];
    });
  };

  const removeFromCart = (productId) =>
    setCart((prev) => prev.filter((i) => i.id !== productId));

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.discounted_price * item.cartQty,
    0
  );

  const cartCount = cart.reduce((sum, item) => sum + item.cartQty, 0);

  return { cart, addToCart, removeFromCart, clearCart, cartTotal, cartCount };
};
```

---

#### FILE: `frontend/src/utils/discountEngine.js`

```javascript
export const calculateDiscount = (expiryDateStr) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr);
  const daysLeft = Math.ceil((expiry - today) / 86400000);

  if (daysLeft <= 0) return { daysLeft, discountPercent: 0, tier: "expired", urgencyLabel: "Expired" };
  if (daysLeft <= 2) return { daysLeft, discountPercent: 60, tier: "hot", urgencyLabel: "Flash Deal" };
  if (daysLeft <= 5) return { daysLeft, discountPercent: 35, tier: "warm", urgencyLabel: "Good Deal" };
  if (daysLeft <= 10) return { daysLeft, discountPercent: 20, tier: "safe", urgencyLabel: "Stock Up" };
  return { daysLeft, discountPercent: 0, tier: "none", urgencyLabel: "No Discount" };
};

export const tierColors = {
  hot: { bg: "#FCEBEB", text: "#791F1F", badge: "#E24B4A", badgeText: "white" },
  warm: { bg: "#FAEEDA", text: "#633806", badge: "#EF9F27", badgeText: "#412402" },
  safe: { bg: "#EAF3DE", text: "#27500A", badge: "#639922", badgeText: "white" },
};
```

---

#### FILE: `frontend/src/components/ProductCard.jsx`

```jsx
import React from "react";
import { tierColors } from "../utils/discountEngine";

export default function ProductCard({ product, onAddToCart }) {
  const colors = tierColors[product.tier] || tierColors.safe;

  return (
    <div style={{
      background: "white",
      border: "1px solid #e5e7eb",
      borderRadius: "12px",
      overflow: "hidden",
      cursor: "pointer",
      transition: "border-color 0.15s",
    }}>
      <div style={{
        background: colors.bg,
        height: "140px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}>
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ fontSize: "48px" }}>🛒</span>
        )}
        <span style={{
          position: "absolute", top: "8px", left: "8px",
          background: colors.badge, color: colors.badgeText,
          fontSize: "11px", fontWeight: "600",
          padding: "3px 8px", borderRadius: "20px",
        }}>
          {product.discount_percent}% off
        </span>
        <span style={{
          position: "absolute", top: "8px", right: "8px",
          background: colors.bg, color: colors.text,
          fontSize: "10px", fontWeight: "500",
          padding: "3px 7px", borderRadius: "20px",
          border: `1px solid ${colors.text}30`,
        }}>
          {product.days_until_expiry}d left
        </span>
      </div>

      <div style={{ padding: "12px" }}>
        <p style={{ fontSize: "10px", color: "#9ca3af", margin: "0 0 3px" }}>
          {product.profiles?.full_name || "Seller"}
        </p>
        <p style={{ fontSize: "14px", fontWeight: "500", margin: "0 0 4px", color: "#111827" }}>
          {product.name}
        </p>

        <div style={{
          height: "3px", background: "#f3f4f6",
          borderRadius: "2px", marginBottom: "8px", overflow: "hidden",
        }}>
          <div style={{
            height: "100%",
            width: `${Math.min((product.discount_percent / 60) * 100, 100)}%`,
            background: colors.badge,
            borderRadius: "2px",
          }} />
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: "6px", marginBottom: "10px" }}>
          <span style={{ fontSize: "16px", fontWeight: "600", color: "#0F6E56" }}>
            ₹{product.discounted_price?.toFixed(0)}
          </span>
          <span style={{ fontSize: "12px", color: "#9ca3af", textDecoration: "line-through" }}>
            ₹{product.original_price?.toFixed(0)}
          </span>
        </div>

        <button
          onClick={() => onAddToCart(product)}
          style={{
            width: "100%", padding: "7px",
            background: "white", color: "#0F6E56",
            border: "1px solid #1D9E75",
            borderRadius: "8px", cursor: "pointer",
            fontSize: "13px", fontWeight: "500",
          }}
        >
          Add to cart
        </button>
      </div>
    </div>
  );
}
```

---

#### FILE: `frontend/src/pages/buyer/Marketplace.jsx`

```jsx
import React, { useState, useEffect } from "react";
import { getProducts } from "../../services/api";
import ProductCard from "../../components/ProductCard";
import toast from "react-hot-toast";

const CATEGORIES = ["all", "dairy", "bakery", "snacks", "beverages", "frozen", "produce"];

export default function Marketplace({ onAddToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("discount");

  useEffect(() => {
    setLoading(true);
    getProducts({ category, sort })
      .then((res) => setProducts(res.data.products || []))
      .catch(() => toast.error("Failed to load products"))
      .finally(() => setLoading(false));
  }, [category, sort]);

  const hotDeals = products.filter((p) => p.tier === "hot");
  const warmDeals = products.filter((p) => p.tier === "warm");
  const safeDeals = products.filter((p) => p.tier === "safe");

  const handleAdd = (product) => {
    onAddToCart(product);
    toast.success(`${product.name} added to cart!`);
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1100px", margin: "0 auto" }}>
      <div style={{
        background: "#E1F5EE", borderRadius: "12px",
        padding: "16px 20px", marginBottom: "20px",
        display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div>
          <p style={{ margin: 0, fontWeight: "500", color: "#085041" }}>
            Save money. Reduce waste.
          </p>
          <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#0F6E56" }}>
            Discounts auto-applied based on expiry date.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          {[
            { label: "1–2 days · 60% off", bg: "#FCEBEB", color: "#791F1F" },
            { label: "3–5 days · 35% off", bg: "#FAEEDA", color: "#633806" },
            { label: "6–10 days · 20% off", bg: "#EAF3DE", color: "#27500A" },
          ].map((badge) => (
            <span key={badge.label} style={{
              background: badge.bg, color: badge.color,
              fontSize: "11px", fontWeight: "500",
              padding: "4px 10px", borderRadius: "20px",
            }}>
              {badge.label}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            style={{
              padding: "5px 14px", borderRadius: "20px", cursor: "pointer",
              background: category === cat ? "#1D9E75" : "white",
              color: category === cat ? "white" : "#6b7280",
              border: `1px solid ${category === cat ? "#1D9E75" : "#e5e7eb"}`,
              fontSize: "13px", fontWeight: "500",
              textTransform: "capitalize",
            }}
          >
            {cat === "all" ? "All deals" : cat}
          </button>
        ))}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          style={{
            marginLeft: "auto", padding: "5px 10px",
            border: "1px solid #e5e7eb", borderRadius: "8px",
            fontSize: "13px", background: "white",
          }}
        >
          <option value="discount">Biggest discount</option>
          <option value="expiry">Expiring soonest</option>
          <option value="price_asc">Price: low to high</option>
        </select>
      </div>

      {loading ? (
        <p style={{ color: "#9ca3af", textAlign: "center", padding: "48px" }}>Loading deals...</p>
      ) : (
        <>
          {hotDeals.length > 0 && (
            <Section title="Flash deals — expiring in 1–2 days" products={hotDeals} onAdd={handleAdd} />
          )}
          {warmDeals.length > 0 && (
            <Section title="Good deals — 3 to 5 days remaining" products={warmDeals} onAdd={handleAdd} />
          )}
          {safeDeals.length > 0 && (
            <Section title="Stock up — 6 to 10 days remaining" products={safeDeals} onAdd={handleAdd} />
          )}
          {products.length === 0 && (
            <p style={{ textAlign: "center", color: "#9ca3af", padding: "48px" }}>
              No products listed yet in this category.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, products, onAdd }) {
  return (
    <div style={{ marginBottom: "32px" }}>
      <p style={{
        fontSize: "11px", fontWeight: "500", color: "#9ca3af",
        textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "12px",
      }}>
        {title}
      </p>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
        gap: "12px",
      }}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} onAddToCart={onAdd} />
        ))}
      </div>
    </div>
  );
}
```

---

#### FILE: `frontend/src/pages/buyer/Cart.jsx`

```jsx
import React from "react";
import { createOrder } from "../../services/api";
import toast from "react-hot-toast";

export default function Cart({ cart, onRemove, onClear, cartTotal }) {
  if (cart.length === 0) {
    return (
      <div style={{ padding: "48px", textAlign: "center" }}>
        <p style={{ fontSize: "32px" }}>🛒</p>
        <p style={{ color: "#9ca3af" }}>Your cart is empty. Go grab some deals!</p>
      </div>
    );
  }

  const handleCheckout = async () => {
    try {
      for (const item of cart) {
        await createOrder({ product_id: item.id, quantity: item.cartQty });
      }
      onClear();
      toast.success("Order placed! Collect your items from the seller.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Checkout failed");
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "700px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "24px" }}>Your cart</h1>

      {cart.map((item) => (
        <div key={item.id} style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "16px", border: "1px solid #e5e7eb",
          borderRadius: "10px", marginBottom: "10px", background: "white",
        }}>
          <div>
            <p style={{ fontWeight: "500", margin: "0 0 2px" }}>{item.name}</p>
            <p style={{ fontSize: "13px", color: "#9ca3af", margin: 0 }}>
              Qty: {item.cartQty} × ₹{item.discounted_price?.toFixed(0)}
              <span style={{
                marginLeft: "8px", fontSize: "11px",
                background: "#FCEBEB", color: "#791F1F",
                padding: "2px 6px", borderRadius: "10px",
              }}>
                {item.discount_percent}% off
              </span>
            </p>
          </div>
          <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
            <span style={{ fontWeight: "600", color: "#0F6E56" }}>
              ₹{(item.discounted_price * item.cartQty).toFixed(0)}
            </span>
            <button
              onClick={() => onRemove(item.id)}
              style={{
                background: "none", border: "none",
                cursor: "pointer", color: "#ef4444", fontSize: "18px",
              }}
            >
              ×
            </button>
          </div>
        </div>
      ))}

      <div style={{
        display: "flex", justifyContent: "space-between",
        padding: "16px 0", borderTop: "2px solid #e5e7eb", marginTop: "8px",
      }}>
        <span style={{ fontWeight: "500" }}>Total saved</span>
        <span style={{ color: "#0F6E56", fontWeight: "600" }}>
          ₹{cart.reduce((sum, i) => sum + (i.original_price - i.discounted_price) * i.cartQty, 0).toFixed(0)}
        </span>
      </div>
      <div style={{
        display: "flex", justifyContent: "space-between",
        padding: "8px 0 16px", borderBottom: "1px solid #e5e7eb",
      }}>
        <span style={{ fontWeight: "600", fontSize: "18px" }}>Total</span>
        <span style={{ fontWeight: "700", fontSize: "20px" }}>₹{cartTotal.toFixed(0)}</span>
      </div>

      <button
        onClick={handleCheckout}
        style={{
          width: "100%", padding: "14px",
          background: "#1D9E75", color: "white",
          border: "none", borderRadius: "10px",
          cursor: "pointer", fontSize: "16px",
          fontWeight: "600", marginTop: "16px",
        }}
      >
        Place order — pay at pickup
      </button>
    </div>
  );
}
```

---

#### FILE: `frontend/src/pages/Login.jsx`

```jsx
import React, { useState } from "react";
import { signInWithEmail, signUpWithEmail } from "../services/supabase";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password) return toast.error("Please fill in all fields");
    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await signUpWithEmail(email, password);
        if (error) throw error;
        toast.success("Account created! Please check your email to confirm.");
      } else {
        const { error } = await signInWithEmail(email, password);
        if (error) throw error;
        navigate("/");
      }
    } catch (err) {
      toast.error(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex",
      alignItems: "center", justifyContent: "center",
      background: "#f9fafb",
    }}>
      <div style={{
        background: "white", border: "1px solid #e5e7eb",
        borderRadius: "16px", padding: "40px",
        width: "360px", textAlign: "center",
      }}>
        <div style={{
          width: "48px", height: "48px", borderRadius: "50%",
          background: "#1D9E75", margin: "0 auto 16px",
          display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: "22px",
        }}>
          🏷️
        </div>
        <h1 style={{ fontSize: "22px", fontWeight: "600", margin: "0 0 4px" }}>
          Expiry Deals
        </h1>
        <p style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "28px" }}>
          Save money. Reduce food waste.
        </p>

        <input
          type="email" value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          style={{
            width: "100%", padding: "10px 12px", marginBottom: "10px",
            border: "1px solid #d1d5db", borderRadius: "8px",
            fontSize: "14px", boxSizing: "border-box",
          }}
        />
        <input
          type="password" value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          style={{
            width: "100%", padding: "10px 12px", marginBottom: "16px",
            border: "1px solid #d1d5db", borderRadius: "8px",
            fontSize: "14px", boxSizing: "border-box",
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            width: "100%", padding: "12px",
            background: loading ? "#9ca3af" : "#1D9E75",
            color: "white", border: "none",
            borderRadius: "8px", cursor: loading ? "not-allowed" : "pointer",
            fontSize: "15px", fontWeight: "500",
          }}
        >
          {loading ? "Please wait..." : isSignUp ? "Create account" : "Sign in"}
        </button>

        <p
          onClick={() => setIsSignUp(!isSignUp)}
          style={{
            marginTop: "16px", fontSize: "13px",
            color: "#1D9E75", cursor: "pointer",
          }}
        >
          {isSignUp ? "Already have an account? Sign in" : "New here? Create an account"}
        </p>
      </div>
    </div>
  );
}
```

---

## 🏪 SECTION 3 — FRONTEND SELLER SIDE (Member 3)

### What is it?
React pages for sellers: list new products with auto-discount preview, manage inventory, and track incoming orders.

#### FILE: `frontend/src/pages/seller/SellerDashboard.jsx`

```jsx
import React, { useState, useEffect } from "react";
import { getSellerProducts, getSellerOrders } from "../../services/api";
import { Link } from "react-router-dom";

export default function SellerDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    getSellerProducts().then((r) => setProducts(r.data.products || []));
    getSellerOrders().then((r) => setOrders(r.data.orders || []));
  }, []);

  const totalSaved = orders.reduce(
    (sum, o) => sum + (o.original_price - o.discounted_price) * o.quantity,
    0
  );

  const kpis = [
    { label: "Active listings", value: products.filter((p) => p.is_active).length },
    { label: "Total orders", value: orders.length },
    { label: "Food waste saved", value: `₹${totalSaved.toFixed(0)}` },
  ];

  return (
    <div style={{ padding: "32px", maxWidth: "1100px", margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
        <div>
          <h1 style={{ margin: 0 }}>Seller dashboard</h1>
          <p style={{ color: "#9ca3af", margin: "4px 0 0" }}>
            Manage your expiry listings and orders
          </p>
        </div>
        <Link to="/seller/list" style={{
          padding: "10px 20px", background: "#1D9E75", color: "white",
          borderRadius: "8px", textDecoration: "none",
          fontWeight: "500", fontSize: "14px",
        }}>
          + List new product
        </Link>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(3, 1fr)",
        gap: "16px", marginBottom: "32px",
      }}>
        {kpis.map((kpi) => (
          <div key={kpi.label} style={{
            background: "#f9fafb", padding: "20px",
            borderRadius: "12px", border: "1px solid #e5e7eb",
          }}>
            <p style={{ fontSize: "13px", color: "#9ca3af", margin: "0 0 8px" }}>{kpi.label}</p>
            <p style={{ fontSize: "26px", fontWeight: "600", margin: 0 }}>{kpi.value}</p>
          </div>
        ))}
      </div>

      <h2 style={{ marginBottom: "12px" }}>Recent orders</h2>
      {orders.slice(0, 5).map((order) => (
        <div key={order.id} style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "14px 16px", background: "white",
          border: "1px solid #e5e7eb", borderRadius: "8px", marginBottom: "8px",
        }}>
          <div>
            <p style={{ fontWeight: "500", margin: 0 }}>{order.products?.name}</p>
            <p style={{ fontSize: "13px", color: "#9ca3af", margin: "2px 0 0" }}>
              Qty: {order.quantity} · Buyer: {order.profiles?.full_name || "Anonymous"}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontWeight: "600", color: "#0F6E56", margin: 0 }}>₹{order.total_amount}</p>
            <span style={{
              fontSize: "11px", padding: "2px 8px", borderRadius: "10px",
              background: order.status === "confirmed" ? "#EAF3DE" : "#FAEEDA",
              color: order.status === "confirmed" ? "#27500A" : "#633806",
            }}>
              {order.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
```

---

#### FILE: `frontend/src/pages/seller/ListProduct.jsx`

```jsx
import React, { useState } from "react";
import { createProduct } from "../../services/api";
import { calculateDiscount, tierColors } from "../../utils/discountEngine";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

const CATEGORIES = ["dairy", "bakery", "snacks", "beverages", "frozen", "produce", "other"];

export default function ListProduct() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", description: "", category: "dairy",
    original_price: "", expiry_date: "", quantity_available: "1",
  });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const discountPreview = form.expiry_date ? calculateDiscount(form.expiry_date) : null;
  const discountedPrice = discountPreview && form.original_price
    ? (parseFloat(form.original_price) * (1 - discountPreview.discountPercent / 100)).toFixed(2)
    : null;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async () => {
    if (!form.name || !form.category || !form.original_price || !form.expiry_date) {
      return toast.error("Please fill in all required fields");
    }
    if (discountPreview && !discountPreview.listable) {
      return toast.error("This product is not eligible for listing. Expiry must be within 10 days.");
    }
    setLoading(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([k, v]) => formData.append(k, v));
      if (image) formData.append("image", image);
      await createProduct(formData);
      toast.success("Product listed successfully!");
      navigate("/seller");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to list product");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: "100%", padding: "10px 12px",
    border: "1px solid #d1d5db", borderRadius: "8px",
    fontSize: "14px", boxSizing: "border-box", marginBottom: "12px",
  };

  return (
    <div style={{ padding: "32px", maxWidth: "640px", margin: "0 auto" }}>
      <h1>List a product</h1>
      <p style={{ color: "#9ca3af", marginBottom: "24px" }}>
        The discount will be auto-calculated based on the expiry date you enter.
      </p>

      <input name="name" value={form.name} onChange={handleChange}
        placeholder="Product name *" style={inputStyle} />

      <textarea name="description" value={form.description} onChange={handleChange}
        placeholder="Description (optional)"
        rows={3}
        style={{ ...inputStyle, resize: "vertical" }} />

      <select name="category" value={form.category} onChange={handleChange} style={inputStyle}>
        {CATEGORIES.map((c) => (
          <option key={c} value={c} style={{ textTransform: "capitalize" }}>{c}</option>
        ))}
      </select>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        <input name="original_price" value={form.original_price} onChange={handleChange}
          placeholder="Original price (₹) *" type="number" style={{ ...inputStyle, marginBottom: 0 }} />
        <input name="quantity_available" value={form.quantity_available} onChange={handleChange}
          placeholder="Quantity *" type="number" style={{ ...inputStyle, marginBottom: 0 }} />
      </div>
      <div style={{ height: "12px" }} />

      <div>
        <label style={{ fontSize: "13px", color: "#6b7280", display: "block", marginBottom: "4px" }}>
          Expiry date *
        </label>
        <input name="expiry_date" value={form.expiry_date} onChange={handleChange}
          type="date"
          min={new Date().toISOString().split("T")[0]}
          style={inputStyle} />
      </div>

      {discountPreview && form.original_price && (
        <div style={{
          padding: "16px",
          background: discountPreview.listable
            ? (tierColors[discountPreview.tier]?.bg || "#EAF3DE")
            : "#FCEBEB",
          borderRadius: "10px",
          marginBottom: "16px",
        }}>
          {discountPreview.listable ? (
            <>
              <p style={{ margin: "0 0 4px", fontWeight: "500", color: tierColors[discountPreview.tier]?.text }}>
                {discountPreview.urgencyLabel} — {discountPreview.discountPercent}% discount auto-applied
              </p>
              <p style={{ margin: 0, fontSize: "13px", color: tierColors[discountPreview.tier]?.text }}>
                Listing price: <strong>₹{discountedPrice}</strong>
                <span style={{ marginLeft: "8px", textDecoration: "line-through", opacity: 0.6 }}>₹{form.original_price}</span>
              </p>
            </>
          ) : (
            <p style={{ margin: 0, color: "#791F1F", fontWeight: "500" }}>
              {discountPreview.daysLeft <= 0
                ? "This product has already expired and cannot be listed."
                : "Products expiring in 11+ days are not eligible for this platform."}
            </p>
          )}
        </div>
      )}

      <div style={{ marginBottom: "16px" }}>
        <label style={{ fontSize: "13px", color: "#6b7280", display: "block", marginBottom: "4px" }}>
          Product image (optional)
        </label>
        <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
      </div>

      <button
        onClick={handleSubmit}
        disabled={loading || (discountPreview && !discountPreview.listable)}
        style={{
          width: "100%", padding: "13px",
          background: loading ? "#9ca3af" : "#1D9E75",
          color: "white", border: "none",
          borderRadius: "8px", cursor: "pointer",
          fontSize: "15px", fontWeight: "500",
        }}
      >
        {loading ? "Listing..." : "Publish listing"}
      </button>
    </div>
  );
}
```

---

#### FILE: `frontend/src/pages/seller/ManageInventory.jsx`

```jsx
import React, { useState, useEffect } from "react";
import { getSellerProducts, updateProduct, deleteProduct } from "../../services/api";
import toast from "react-hot-toast";

export default function ManageInventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    getSellerProducts()
      .then((r) => setProducts(r.data.products || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleToggle = async (product) => {
    try {
      await updateProduct(product.id, { is_active: !product.is_active });
      toast.success(product.is_active ? "Listing paused" : "Listing activated");
      load();
    } catch {
      toast.error("Failed to update listing");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await deleteProduct(id);
      toast.success("Listing deleted");
      load();
    } catch {
      toast.error("Delete failed");
    }
  };

  if (loading) return <p style={{ padding: "32px", color: "#9ca3af" }}>Loading inventory...</p>;

  return (
    <div style={{ padding: "32px", maxWidth: "900px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "24px" }}>My listings</h1>

      {products.length === 0 ? (
        <p style={{ color: "#9ca3af" }}>No products listed yet.</p>
      ) : (
        products.map((p) => (
          <div key={p.id} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "16px", background: "white",
            border: "1px solid #e5e7eb", borderRadius: "10px", marginBottom: "10px",
            opacity: p.is_active ? 1 : 0.6,
          }}>
            <div>
              <p style={{ fontWeight: "500", margin: 0 }}>{p.name}</p>
              <p style={{ fontSize: "13px", color: "#9ca3af", margin: "3px 0 0" }}>
                {p.days_until_expiry}d left ·
                <span style={{ color: "#0F6E56", fontWeight: "500" }}> {p.discount_percent}% off</span>
                · ₹{p.discounted_price?.toFixed(0)} (was ₹{p.original_price})
                · Qty: {p.quantity_available}
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => handleToggle(p)}
                style={{
                  padding: "6px 12px", borderRadius: "6px", cursor: "pointer",
                  background: p.is_active ? "#EAF3DE" : "#f3f4f6",
                  color: p.is_active ? "#27500A" : "#6b7280",
                  border: "1px solid #e5e7eb", fontSize: "13px",
                }}
              >
                {p.is_active ? "Active" : "Paused"}
              </button>
              <button
                onClick={() => handleDelete(p.id)}
                style={{
                  padding: "6px 12px", borderRadius: "6px", cursor: "pointer",
                  background: "#FCEBEB", color: "#791F1F",
                  border: "1px solid #fecaca", fontSize: "13px",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
```

---

#### FILE: `frontend/src/pages/seller/SellerOrders.jsx`

```jsx
import React, { useState, useEffect } from "react";
import { getSellerOrders, updateOrderStatus } from "../../services/api";
import toast from "react-hot-toast";

const STATUS_FLOW = ["pending", "confirmed", "picked_up"];

export default function SellerOrders() {
  const [orders, setOrders] = useState([]);

  const load = () =>
    getSellerOrders().then((r) => setOrders(r.data.orders || []));

  useEffect(() => { load(); }, []);

  const handleStatus = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      toast.success(`Order marked as ${newStatus}`);
      load();
    } catch {
      toast.error("Status update failed");
    }
  };

  return (
    <div style={{ padding: "32px", maxWidth: "900px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "24px" }}>Incoming orders</h1>

      {orders.length === 0 ? (
        <p style={{ color: "#9ca3af" }}>No orders yet.</p>
      ) : (
        orders.map((order) => {
          const nextStatus = STATUS_FLOW[STATUS_FLOW.indexOf(order.status) + 1];
          return (
            <div key={order.id} style={{
              padding: "16px", background: "white",
              border: "1px solid #e5e7eb", borderRadius: "10px", marginBottom: "10px",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <p style={{ fontWeight: "500", margin: 0 }}>{order.products?.name}</p>
                  <p style={{ fontSize: "13px", color: "#9ca3af", margin: "3px 0 0" }}>
                    Buyer: {order.profiles?.full_name || "N/A"} · {order.profiles?.phone || "No phone"}
                  </p>
                  <p style={{ fontSize: "13px", color: "#9ca3af", margin: "2px 0 0" }}>
                    Qty: {order.quantity} · Total: <strong style={{ color: "#0F6E56" }}>₹{order.total_amount}</strong>
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{
                    padding: "3px 10px", borderRadius: "12px", fontSize: "12px",
                    background: order.status === "picked_up" ? "#EAF3DE" : "#FAEEDA",
                    color: order.status === "picked_up" ? "#27500A" : "#633806",
                  }}>
                    {order.status}
                  </span>
                  {nextStatus && (
                    <button
                      onClick={() => handleStatus(order.id, nextStatus)}
                      style={{
                        display: "block", marginTop: "8px",
                        padding: "6px 12px", background: "#1D9E75", color: "white",
                        border: "none", borderRadius: "6px", cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      Mark as {nextStatus}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
```

---

#### FILE: `frontend/src/App.jsx`

```jsx
import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./hooks/useAuth";
import { useCart } from "./hooks/useCart";
import { signOut } from "./services/supabase";
import Login from "./pages/Login";
import Marketplace from "./pages/buyer/Marketplace";
import Cart from "./pages/buyer/Cart";
import SellerDashboard from "./pages/seller/SellerDashboard";
import ListProduct from "./pages/seller/ListProduct";
import ManageInventory from "./pages/seller/ManageInventory";
import SellerOrders from "./pages/seller/SellerOrders";

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ padding: "48px", textAlign: "center" }}>Loading...</div>;
  return user ? children : <Navigate to="/login" />;
}

const buyerLinks = [
  { to: "/", label: "Browse deals" },
  { to: "/cart", label: "Cart" },
];

const sellerLinks = [
  { to: "/seller", label: "Dashboard" },
  { to: "/seller/list", label: "+ New listing" },
  { to: "/seller/inventory", label: "My listings" },
  { to: "/seller/orders", label: "Orders" },
];

function Layout({ children, cartCount }) {
  const [mode, setMode] = React.useState("buyer");

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <nav style={{
        width: "220px", borderRight: "1px solid #e5e7eb",
        padding: "24px 16px", display: "flex",
        flexDirection: "column", gap: "4px",
        background: "white",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "20px" }}>
          <div style={{
            width: "28px", height: "28px", borderRadius: "50%",
            background: "#1D9E75", display: "flex",
            alignItems: "center", justifyContent: "center", fontSize: "14px",
          }}>
            🏷️
          </div>
          <span style={{ fontWeight: "600", fontSize: "15px" }}>Expiry Deals</span>
        </div>

        <div style={{
          display: "flex", background: "#f3f4f6",
          borderRadius: "8px", padding: "3px", marginBottom: "12px",
        }}>
          {["buyer", "seller"].map((m) => (
            <button key={m} onClick={() => setMode(m)} style={{
              flex: 1, padding: "5px", border: "none", cursor: "pointer",
              borderRadius: "6px", fontSize: "12px", fontWeight: "500",
              background: mode === m ? "white" : "transparent",
              color: mode === m ? "#111827" : "#9ca3af",
            }}>
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>

        {(mode === "buyer" ? buyerLinks : sellerLinks).map((link) => (
          <Link key={link.to} to={link.to} style={{
            padding: "8px 12px", borderRadius: "8px",
            textDecoration: "none", color: "#374151",
            fontSize: "14px", display: "flex",
            justifyContent: "space-between", alignItems: "center",
          }}>
            {link.label}
            {link.to === "/cart" && cartCount > 0 && (
              <span style={{
                background: "#1D9E75", color: "white",
                borderRadius: "50%", width: "18px", height: "18px",
                fontSize: "11px", display: "flex",
                alignItems: "center", justifyContent: "center",
              }}>
                {cartCount}
              </span>
            )}
          </Link>
        ))}

        <button
          onClick={signOut}
          style={{
            marginTop: "auto", padding: "8px 12px",
            border: "1px solid #e5e7eb", borderRadius: "8px",
            cursor: "pointer", background: "none",
            color: "#9ca3af", fontSize: "14px",
          }}
        >
          Sign out
        </button>
      </nav>

      <main style={{ flex: 1, background: "#f9fafb", minHeight: "100vh" }}>
        {children}
      </main>
    </div>
  );
}

export default function App() {
  const { cart, addToCart, removeFromCart, clearCart, cartTotal, cartCount } = useCart();

  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={
          <PrivateRoute>
            <Layout cartCount={cartCount}>
              <Marketplace onAddToCart={addToCart} />
            </Layout>
          </PrivateRoute>
        } />
        <Route path="/cart" element={
          <PrivateRoute>
            <Layout cartCount={cartCount}>
              <Cart cart={cart} onRemove={removeFromCart} onClear={clearCart} cartTotal={cartTotal} />
            </Layout>
          </PrivateRoute>
        } />
        <Route path="/seller" element={
          <PrivateRoute><Layout cartCount={cartCount}><SellerDashboard /></Layout></PrivateRoute>
        } />
        <Route path="/seller/list" element={
          <PrivateRoute><Layout cartCount={cartCount}><ListProduct /></Layout></PrivateRoute>
        } />
        <Route path="/seller/inventory" element={
          <PrivateRoute><Layout cartCount={cartCount}><ManageInventory /></Layout></PrivateRoute>
        } />
        <Route path="/seller/orders" element={
          <PrivateRoute><Layout cartCount={cartCount}><SellerOrders /></Layout></PrivateRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}
```

---

### Step 5 — Run the Frontend

```bash
cd frontend
npm start
```

Opens at: `http://localhost:3000`

---

## 🔗 SECTION 4 — RUNNING EVERYTHING TOGETHER (2 Terminals)

```
Terminal 1 — Backend (Node.js)
Terminal 2 — Frontend (React)
```

### Terminal 1

```bash
cd expiry-deals/backend
npm run dev
# ✅ Backend running at http://localhost:3001
```

### Terminal 2

```bash
cd expiry-deals/frontend
npm start
# Opens http://localhost:3000
```

### Full Request Flow

```
Buyer opens Marketplace in browser (port 3000)
         ↓
React calls GET /api/products?sort=discount
         ↓
Node.js backend (port 3001) verifies Supabase JWT token
         ↓
Backend fetches products from Supabase PostgreSQL
         ↓
discountEngine.js calculates discount for each product
         ↓
Returns enriched products with discount_percent, discounted_price, tier
         ↓
React renders ProductCard components with urgency badges
         ↓
Buyer clicks "Add to cart" → useCart() hook manages local state
         ↓
Buyer places order → POST /api/orders
         ↓
Backend checks product availability, calculates final total
         ↓
Saves order to Supabase, decrements product quantity
         ↓
Order confirmation shown to buyer
```

---

## ☁️ SECTION 5 — SUPABASE SETUP (Member 4)

### Step 1 — Create Supabase Project

1. Go to [supabase.com](https://supabase.com) → Sign up or log in
2. Click "New project" → Give it a name: `expiry-deals`
3. Choose a strong database password and save it
4. Select your region (e.g. `ap-south-1` for India)
5. Click "Create new project" — wait ~2 minutes

### Step 2 — Run the Database Schema

1. In the Supabase dashboard → go to **SQL Editor**
2. Paste and run all SQL from the **DATABASE SCHEMA** section at the top of this guide, in order:
   - `profiles` table
   - `products` table
   - `orders` table

### Step 3 — Create Storage Bucket

1. Go to **Storage** in the sidebar
2. Click "New bucket"
3. Name it: `product-images`
4. Set to **Public**
5. Click "Create bucket"

### Step 4 — Enable Email Auth

1. Go to **Authentication → Providers**
2. Ensure "Email" is enabled (it is by default)
3. For production, disable "Confirm email" or configure your email provider

### Step 5 — Get Your API Keys

1. Go to **Project Settings → API**
2. Copy the following and share with teammates securely:

```
Project URL: https://xxxxxxxxxxxx.supabase.co
anon/public key: eyJ...
service_role key: eyJ... (NEVER share publicly or commit to git)
```

### Step 6 — Fill All .env Files

`backend/.env`:
```env
PORT=3001
FRONTEND_URL=http://localhost:3000
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...service_role_key...
SUPABASE_ANON_KEY=eyJ...anon_key...
```

`frontend/.env.local`:
```env
REACT_APP_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
REACT_APP_SUPABASE_ANON_KEY=eyJ...anon_key...
REACT_APP_BACKEND_URL=http://localhost:3001
```

### Step 7 — Deploy to Production (Optional for MVP)

**Backend → Render**
1. Go to [render.com](https://render.com) → New → Web Service
2. Connect your GitHub repo, set root directory to `backend`
3. Build command: `npm install`
4. Start command: `node server.js`
5. Add all environment variables from `backend/.env`

**Frontend → Vercel**
1. Go to [vercel.com](https://vercel.com) → New Project
2. Connect GitHub repo, set root to `frontend`
3. Add environment variables from `frontend/.env.local`
4. Update `REACT_APP_BACKEND_URL` to your Render backend URL

---

## 📋 SECTION 6 — TESTING THE FULL INTEGRATION

### Test 1 — Health Check (no Supabase needed)

```bash
curl http://localhost:3001/api/health
# Expected: {"status":"ok","service":"expiry-deals-backend","timestamp":"..."}
```

### Test 2 — Auth Flow (needs Supabase)

1. Open `http://localhost:3000`
2. Click "New here? Create an account"
3. Enter email + password → Create account
4. Check Supabase Dashboard → Authentication → Users to confirm user created
5. Sign in → should see Marketplace

### Test 3 — Full Listing + Order Flow (needs Supabase)

1. Sign in to the app
2. Switch to "Seller" mode in the sidebar
3. Click "+ New listing"
4. Fill in product name, price ₹100, expiry date = tomorrow
5. Should see: "Flash Deal — 60% discount auto-applied. Listing price: ₹40"
6. Click "Publish listing"
7. Switch to "Buyer" mode in sidebar
8. Product should appear in "Flash deals" section with 60% badge
9. Click "Add to cart" → Cart count in nav should update
10. Go to Cart → Click "Place order — pay at pickup"
11. Switch to Seller → Orders → Should show the order with "pending" status
12. Click "Mark as confirmed"

### Sample Test Products to Create

| Product | Price | Expiry | Expected Discount |
|---------|-------|--------|------------------|
| Fresh milk 500ml | ₹50 | Tomorrow | 60% → ₹20 |
| Bread loaf | ₹60 | 4 days from now | 35% → ₹39 |
| Cheese slices | ₹120 | 8 days from now | 20% → ₹96 |
| Biscuits pack | ₹40 | 15 days from now | Not eligible |

---

## 🚨 SECTION 7 — IMPORTANT RULES FOR TEAMMATES

### Never Commit These Files

```
.env
.env.local
node_modules/
```

### Git Workflow

```bash
# Always pull before starting work
git pull origin main

# Work on your own branch
git checkout -b feature/backend-api          # Member 1
git checkout -b feature/frontend-buyer       # Member 2
git checkout -b feature/frontend-seller      # Member 3
git checkout -b feature/supabase-deployment  # Member 4

# Commit often
git add .
git commit -m "feat(backend): add discount engine and product routes"

# Push your branch
git push origin feature/backend-api

# Create Pull Request on GitHub for review before merging
```

### Port Reference

| Service | Port | Command |
|---------|------|---------|
| Backend | 3001 | `npm run dev` |
| Frontend | 3000 | `npm start` |

### Common Issues

**"Cannot connect to backend"**
→ Check backend is running on port 3001. Check `REACT_APP_BACKEND_URL` in frontend `.env.local`.

**"Invalid token" on API calls**
→ User session expired. Sign out and sign in again.

**"Product not eligible for listing"**
→ The expiry date is more than 10 days away. The platform only accepts near-expiry products.

**"Image upload failed"**
→ Check that the `product-images` bucket exists in Supabase Storage and is set to Public.

**Products not showing discounts**
→ Double check the `expiry_date` column is in `YYYY-MM-DD` format (ISO date string).

---

## ✅ SECTION 8 — COMPLETION CHECKLIST

```
BACKEND (Member 1) ⏳
  ⏳ server.js running on port 3001
  ⏳ discountEngine.js — tier logic correct and tested
  ⏳ /api/products — GET returns enriched products with discount fields
  ⏳ /api/products — POST creates listing, rejects if not eligible
  ⏳ /api/orders — POST places order, decrements quantity
  ⏳ /api/orders/seller — GET returns seller's incoming orders
  ⏳ Image upload to Supabase Storage working
  ⏳ .env filled with Supabase keys (Member 4 provides)

FRONTEND BUYER (Member 2) ⏳
  ⏳ Marketplace page shows products grouped by urgency tier
  ⏳ Category filter chips working
  ⏳ Sort dropdown (discount, expiry, price) working
  ⏳ ProductCard shows discount badge, days left, and urgency bar
  ⏳ Cart state managed via useCart hook
  ⏳ Cart page shows savings summary and order placement
  ⏳ .env.local filled (Member 4 provides Supabase config)

FRONTEND SELLER (Member 3) ⏳
  ⏳ ListProduct page shows live discount preview as seller types expiry date
  ⏳ Ineligible products are blocked before submission
  ⏳ ManageInventory shows all listings with pause/delete
  ⏳ SellerOrders shows incoming orders with status update buttons
  ⏳ SellerDashboard shows KPI cards (active listings, orders, waste saved)

SUPABASE / DEPLOYMENT (Member 4) ⏳
  ⏳ Supabase project created
  ⏳ profiles, products, orders tables created with RLS policies
  ⏳ product-images storage bucket created (public)
  ⏳ Email Auth enabled
  ⏳ API keys collected and shared securely with team
  ⏳ backend/.env filled and shared
  ⏳ frontend/.env.local filled and shared
  ⏳ (Optional) Backend deployed to Render
  ⏳ (Optional) Frontend deployed to Vercel
```

---

*Last updated: April 2026*
*Backend: Node.js 20 + Express | Frontend: React 18 | Database: Supabase (PostgreSQL) | Auth: Supabase Auth*
