# GAACC ERP System

A comprehensive ERP system built with Node.js + MySQL backend and Next.js + TailwindCSS frontend, inspired by FrontAccounting functionality.

## Features

- **Sales Management**: Orders, invoices, payments
- **Customer Management**: Complete customer database
- **Inventory Management**: Stock tracking, movements, low stock alerts
- **Product Management**: Products, categories, pricing
- **Reporting**: Sales, inventory, and financial reports
- **User Management**: Role-based access control
- **Dashboard**: Real-time analytics and insights

## Tech Stack

### Backend
- Node.js with Express
- MySQL database
- JWT authentication
- bcrypt for password hashing
- Joi validation
- Rate limiting and security middleware

### Frontend
- Next.js 14 (App Router)
- TypeScript
- TailwindCSS
- React Query for data fetching
- React Hook Form
- Heroicons for icons
- Recharts for charts

## Project Structure

```
gaacc-erp/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── database/
│   │   └── schema.sql
│   ├── routes/
│   │   ├── auth.js
│   │   ├── sales.js
│   │   ├── customers.js
│   │   ├── products.js
│   │   ├── inventory.js
│   │   └── reports.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── dashboard/
│   │   │   ├── login/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── globals.css
│   │   └── contexts/
│   │       └── AuthContext.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── next.config.js
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- MySQL (v8 or higher)
- npm or yarn

### 1. Database Setup

1. Create a MySQL database:
```sql
CREATE DATABASE gaacc_erp;
```

2. Import the database schema:
```bash
mysql -u root -p gaacc_erp < backend/database/schema.sql
```

### 2. Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### 3. Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the frontend development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Default Login Credentials

- **Username**: admin
- **Password**: admin123

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration (admin only)
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Sales
- `GET /api/sales/orders` - Get sales orders
- `POST /api/sales/orders` - Create sales order
- `GET /api/sales/orders/:id` - Get sales order details
- `PATCH /api/sales/orders/:id/status` - Update order status
- `GET /api/sales/invoices` - Get invoices
- `POST /api/sales/invoices` - Create invoice
- `GET /api/sales/dashboard` - Get dashboard data

### Customers
- `GET /api/customers` - Get customers
- `POST /api/customers` - Create customer
- `GET /api/customers/:id` - Get customer details
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Delete customer

### Products
- `GET /api/products` - Get products
- `POST /api/products` - Create product
- `GET /api/products/:id` - Get product details
- `PUT /api/products/:id` - Update product
- `GET /api/products/categories/all` - Get categories

### Inventory
- `GET /api/inventory/summary` - Get inventory summary
- `GET /api/inventory/low-stock` - Get low stock items
- `GET /api/inventory/movements` - Get stock movements
- `POST /api/inventory/movements` - Create stock movement

### Reports
- `GET /api/reports/sales` - Sales reports
- `GET /api/reports/inventory` - Inventory reports
- `GET /api/reports/financial` - Financial reports

## Database Schema

The system includes the following main tables:
- `users` - User accounts and roles
- `customers` - Customer information
- `suppliers` - Supplier information
- `products` - Product catalog
- `categories` - Product categories
- `sales_orders` - Sales orders
- `sales_order_details` - Sales order line items
- `invoices` - Customer invoices
- `invoice_details` - Invoice line items
- `payments` - Payment records
- `stock_moves` - Inventory movements

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- Input validation with Joi
- CORS protection
- SQL injection prevention with parameterized queries

## Development

### Running Tests
```bash
# Backend
cd backend && npm test

# Frontend
cd frontend && npm test
```

### Building for Production
```bash
# Backend
cd backend && npm start

# Frontend
cd frontend && npm run build && npm start
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the repository.

---

**Note**: This ERP system is inspired by FrontAccounting but built with modern technologies and best practices. It provides similar functionality with improved user experience and performance.
