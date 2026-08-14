# InvenTrack — Production-Grade MERN Inventory Management System

A full-stack Inventory Management Web Application designed with a core focus on **MongoDB best practices**, enterprise scalability, clean UI/UX, and complete data safety.

---

## 🚀 Key MongoDB & System Architecture Highlights

1. **MongoDB Connection Pooling (`maxPoolSize: 10`, `minPoolSize: 5`)**: Optimized for heavy concurrent workloads and scalable web server requests.
2. **MongoDB ACID Transactions (`startSession()`, `startTransaction()`)**: Ensures atomic updates when recording stock movements or processing orders—preventing stock discrepancy race conditions.
3. **Write Concern (`w: majority`, `j: true`)**: Guarantees data durability and write confirmations on disk before returning responses.
4. **8 Compound & Text Indexes**: Applied across SKUs, Category filters, Supplier refs, and Low Stock calculations (`$lte: ['$stockQuantity', '$minStockLevel']`).
5. **MongoDB Aggregation Pipelines**: Used in dashboard & reports for real-time calculations (inventory valuation, profit margin, stock movement trends).

---

## 💻 Tech Stack

- **Frontend**: React.js (Vite), React Router v6, React Hook Form, Recharts, Lucide Icons, React Hot Toast
- **Backend**: Node.js, Express.js, Mongoose ODM
- **Database**: MongoDB / MongoDB Compass (`mongodb://localhost:27017/inventory_db`)
- **Security**: JWT Authentication, Bcrypt password hashing, Helmet HTTP Security Headers, Express Rate Limit

---

## 🛠️ How to Setup and Run

### Step 1: Install Dependencies

Run from the root directory `c:\Users\HLBS\New folder\inventory-app`:

```bash
npm run install-all
```

*(Or navigate into both `client/` and `server/` and run `npm install`)*

---

### Step 2: Ensure MongoDB Compass / Service is Running

Make sure MongoDB is running locally on port `27017`:
- Open **MongoDB Compass**
- Connect to `mongodb://localhost:27017`
- The app will automatically create the database `inventory_db`

---

### Step 3: Seed Sample Data (Optional but Recommended)

In the `server` directory, run:

```bash
cd server
node seed.js
```

This creates default demo users:
- **Admin**: `admin@inventrack.com` | Password: `Admin@123`
- **Manager**: `manager@inventrack.com` | Password: `Manager@123`

---

### Step 4: Run the Application

From the root `inventory-app` folder:

```bash
npm run dev
```

Or start frontend & backend separately:

```bash
# Terminal 1 (Backend - Port 5000)
cd server
npm run dev

# Terminal 2 (Frontend - Port 3000)
cd client
npm run dev
```

Open your browser at **http://localhost:3000**

---

## 📊 App Pages & Features Included

- 🟢 **Dashboard**: 4 KPI cards, Line Chart (Stock In/Out), Pie Chart (Category distribution), Bar Chart (Monthly Sales), Low stock alert banner.
- 📦 **Products**: Complete product catalog with search, SKU generator, low stock status pills, category/supplier filters, and CSV export.
- 🏷️ **Categories**: Color-coded category manager with product counters.
- 🏢 **Warehouses / Locations**: Capacity usage bars and location manager.
- 🚚 **Suppliers**: Vendor directory, ratings, contact info, and payment terms.
- 🔄 **Stock Movements**: Full audit log tracking every inventory change with before/after snapshots.
- 📋 **Purchase Orders & Sales Orders**: PO/SO creation with dynamic item row builders and order status workflow (`pending` → `approved` → `received`/`fulfilled`).
- 📈 **Reports**: Overview, Revenue vs Cost, Stock Valuation, Movement statistics, and CSV/PDF download options.
- 👥 **User Management**: Admin control over user roles (`admin`, `manager`, `staff`).
- ⚙️ **Settings**: Profile, Password change, Currency preferences, and MongoDB Connection diagnostics panel.
