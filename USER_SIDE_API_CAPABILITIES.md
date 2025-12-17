# 📄 USER SIDE API CAPABILITIES

> **Auto-generated API Documentation**  
> **Base URL:** `http://localhost:5000`  
> **Last Updated:** December 16, 2025

---

## 📋 Table of Contents

1. [Authentication & User Management](#1-authentication--user-management)
2. [Products](#2-products)
3. [Cart Management](#3-cart-management)
4. [Orders](#4-orders)
5. [Wishlist](#5-wishlist)
6. [Categories](#6-categories)
7. [Banners](#7-banners)
8. [Coupons](#8-coupons)
9. [Contact Us](#9-contact-us)
10. [Support Tickets](#10-support-tickets)
11. [Admin APIs](#11-admin-apis)

---

## Authentication Levels

| Level | Symbol | Description |
|-------|--------|-------------|
| Public | 🌐 | No authentication required |
| User | 👤 | Requires user login token |
| Admin | 🔐 | Requires admin login token |

---

## 1. Authentication & User Management

### User Routes — `/api/users`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `POST` | `/api/users/register` | 🌐 Public | Register new user account |
| `POST` | `/api/users/login` | 🌐 Public | User login, returns JWT token |
| `POST` | `/api/users/forgot-password` | 🌐 Public | Request password reset email |
| `POST` | `/api/users/reset-password/:token` | 🌐 Public | Reset password with token |
| `GET` | `/api/users/profile` | 👤 User | Get logged-in user's profile |
| `PUT` | `/api/users/profile` | 👤 User | Update user profile |
| `GET` | `/api/users/profile/addresses` | 👤 User | Get user's saved addresses |
| `POST` | `/api/users/profile/addresses` | 👤 User | Add new address |
| `PUT` | `/api/users/address` | 👤 User | Add/Update address |
| `DELETE` | `/api/users/address/:id` | 👤 User | Delete specific address |
| `GET` | `/api/users/` | 🔐 Admin | Get all users list |
| `GET` | `/api/users/:id` | 🔐 Admin | Get specific user by ID |
| `DELETE` | `/api/users/:id` | 🔐 Admin | Delete user account |

---

## 2. Products

### Product Routes — `/api/products`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/products` | 🌐 Public | List all active products |
| `GET` | `/api/products/:id` | 🌐 Public | Get single product details |
| `GET` | `/api/products/category/:cat` | 🌐 Public | Filter products by category |
| `GET` | `/api/products/search?q=keyword` | 🌐 Public | Search products by keyword |
| `GET` | `/api/products/:id/reviews` | 🌐 Public | Get product reviews |
| `POST` | `/api/products/:id/reviews` | 👤 User | Submit product review |
| `GET` | `/api/products/admin-list` | 🔐 Admin | Get all products (active + inactive) |
| `POST` | `/api/products/create` | 🔐 Admin | Create new product |
| `PUT` | `/api/products/update/:id` | 🔐 Admin | Update product |
| `DELETE` | `/api/products/delete/:id` | 🔐 Admin | Delete product |

---

## 3. Cart Management

### Cart Routes — `/api/cart`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/cart` | 👤 User | Get current user's cart |
| `POST` | `/api/cart` | 👤 User | Add item to cart |
| `PUT` | `/api/cart/item/:itemId` | 👤 User | Update item quantity |
| `DELETE` | `/api/cart/item/:itemId` | 👤 User | Remove item from cart |
| `DELETE` | `/api/cart` | 👤 User | Clear entire cart |
| `POST` | `/api/cart/coupon` | 👤 User | Apply coupon code |
| `DELETE` | `/api/cart/coupon` | 👤 User | Remove applied coupon |

---

## 4. Orders

### Order Routes — `/api/orders`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `POST` | `/api/orders/createorder` | 👤 User | Place new order from cart |
| `GET` | `/api/orders/myorders` | 👤 User | Get user's order history |
| `GET` | `/api/orders/:id` | 👤 User | Get specific order details |
| `GET` | `/api/orders/:id/track` | 👤 User | Track order status |
| `GET` | `/api/orders/getallorders` | 🔐 Admin | Get all orders |
| `PUT` | `/api/orders/:id/status` | 🔐 Admin | Update order status |
| `PUT` | `/api/orders/bulk/status` | 🔐 Admin | Bulk update order statuses |
| `PUT` | `/api/orders/bulk/cancel` | 🔐 Admin | Bulk cancel orders |

---

## 5. Wishlist

### Wishlist Routes — `/api/wishlist`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/wishlist` | 👤 User | Get user's wishlist |
| `POST` | `/api/wishlist` | 👤 User | Toggle product in wishlist (add/remove) |

---

## 6. Categories

### Category Routes — `/api/categories`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/categories` | 🌐 Public | Get all categories |
| `POST` | `/api/categories` | 🔐 Admin | Create new category |
| `PUT` | `/api/categories/:id` | 🔐 Admin | Update category |
| `DELETE` | `/api/categories/:id` | 🔐 Admin | Delete category |

---

## 7. Banners

### Banner Routes — `/api/banners`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/banners` | 🌐 Public | Get all active banners |
| `POST` | `/api/banners` | 🔐 Admin | Create new banner |
| `DELETE` | `/api/banners/:id` | 🔐 Admin | Delete banner |

---

## 8. Coupons

### Coupon Routes — `/api/coupons`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/coupons/available` | 👤 User | Get available coupons for user |
| `GET` | `/api/coupons` | 🔐 Admin | List all coupons |
| `GET` | `/api/coupons/:id` | 🔐 Admin | Get specific coupon |
| `POST` | `/api/coupons` | 🔐 Admin | Create new coupon |
| `DELETE` | `/api/coupons/:id` | 🔐 Admin | Delete coupon |

---

## 9. Contact Us

### Contact Routes — `/api/contact`

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `POST` | `/api/contact` | 🌐 Public | Submit contact form (no login required) |
| `GET` | `/api/contact` | 🔐 Admin | Get all contact messages |
| `GET` | `/api/contact/:id` | 🔐 Admin | Get specific message |
| `POST` | `/api/contact/:id/reply` | 🔐 Admin | Reply to message (sends email) |
| `PUT` | `/api/contact/:id/status` | 🔐 Admin | Update message status |
| `DELETE` | `/api/contact/:id` | 🔐 Admin | Delete message |

---

## 10. Support Tickets

### Support Routes — `/api/support`

#### User Endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `POST` | `/api/support/tickets` | 👤 User | Create new support ticket |
| `GET` | `/api/support/tickets` | 👤 User | Get user's tickets |
| `GET` | `/api/support/tickets/:id` | 👤 User | Get ticket details with messages |
| `POST` | `/api/support/tickets/:id/messages` | 👤 User | Add message to ticket |
| `PUT` | `/api/support/tickets/:id/close` | 👤 User | Close support ticket |
| `PUT` | `/api/support/tickets/:id/reopen` | 👤 User | Reopen closed ticket |

#### Admin Endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/support/admin/stats` | 🔐 Admin | Get support dashboard stats |
| `GET` | `/api/support/admin/tickets` | 🔐 Admin | Get all tickets with filters |
| `GET` | `/api/support/admin/tickets/:id` | 🔐 Admin | Get any ticket details |
| `POST` | `/api/support/admin/tickets/:id/messages` | 🔐 Admin | Admin reply to ticket |
| `PUT` | `/api/support/admin/tickets/:id/assign` | 🔐 Admin | Assign ticket to admin |
| `PUT` | `/api/support/admin/tickets/:id/priority` | 🔐 Admin | Update ticket priority |
| `PUT` | `/api/support/admin/tickets/:id/status` | 🔐 Admin | Update ticket status |

---

## 11. Admin APIs

### Admin Routes — `/api/admin`

#### Authentication & Profile

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `POST` | `/api/admin/register` | 🌐 Public* | Register new admin (requires secret) |
| `POST` | `/api/admin/login` | 🌐 Public | Admin login |
| `GET` | `/api/admin/profile` | 🔐 Admin | Get admin profile |
| `PUT` | `/api/admin/profile` | 🔐 Admin | Update admin profile |

#### Dashboard

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/dashboard/stats` | 🔐 Admin | Get dashboard statistics |
| `GET` | `/api/admin/dashboard/sales-chart` | 🔐 Admin | Get sales chart data |
| `GET` | `/api/admin/orders/recent` | 🔐 Admin | Get recent orders |
| `GET` | `/api/admin/products/low-stock` | 🔐 Admin | Get low stock products |

#### Order Management

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/orders` | 🔐 Admin | Get all orders (with filters) |
| `GET` | `/api/admin/orders/:orderId` | 🔐 Admin | Get single order details |
| `PUT` | `/api/admin/orders/:orderId/confirm` | 🔐 Admin | Confirm pending order |
| `PUT` | `/api/admin/orders/:orderId/status` | 🔐 Admin | Update order status with tracking |
| `PUT` | `/api/admin/orders/:orderId/cancel` | 🔐 Admin | Cancel order (restocks products) |

#### Invoice Management

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/orders/:orderId/invoice` | 🔐 Admin | Download invoice PDF |
| `GET` | `/api/admin/orders/:orderId/invoice/view` | 🔐 Admin | View invoice data (JSON) |
| `POST` | `/api/admin/orders/:orderId/invoice/regenerate` | 🔐 Admin | Regenerate invoice PDF |
| `POST` | `/api/admin/orders/:orderId/invoice/resend` | 🔐 Admin | Resend invoice email to customer |

#### User Management

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/users/:userId` | 🔐 Admin | Get customer details (360 view) |
| `PUT` | `/api/admin/users/:userId/block` | 🔐 Admin | Block/Unblock user |

#### Stock Management

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/stock-logs/:productId` | 🔐 Admin | View stock change logs |

#### Reports

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| `GET` | `/api/admin/reports/sales` | 🔐 Admin | Export sales report (CSV) |

---

## 📊 API Summary

| Category | Public | User | Admin | Total |
|----------|--------|------|-------|-------|
| Auth & Users | 4 | 6 | 3 | 13 |
| Products | 5 | 1 | 4 | 10 |
| Cart | 0 | 7 | 0 | 7 |
| Orders | 0 | 4 | 4 | 8 |
| Wishlist | 0 | 2 | 0 | 2 |
| Categories | 1 | 0 | 3 | 4 |
| Banners | 1 | 0 | 2 | 3 |
| Coupons | 0 | 1 | 4 | 5 |
| Contact | 1 | 0 | 5 | 6 |
| Support | 0 | 6 | 7 | 13 |
| Admin | 2 | 0 | 17 | 19 |
| **TOTAL** | **14** | **27** | **49** | **90** |

---

## 🔑 Authentication Headers

All protected endpoints require the following header:

```
Authorization: Bearer <JWT_TOKEN>
```

### Getting a Token

**User Token:**
```bash
POST /api/users/login
Body: { "email": "user@example.com", "password": "password123" }
```

**Admin Token:**
```bash
POST /api/admin/login
Body: { "email": "admin@example.com", "password": "adminpassword" }
```

---

## 📝 Notes

1. **Stock Management:** Orders automatically validate and deduct stock when placed. Cancelled orders restore stock automatically.

2. **Rate Limiting:** The `/forgot-password` endpoint is rate-limited to prevent abuse.

3. **File Uploads:** Category images require `multipart/form-data` with field name `image`.

4. **Pagination:** Many list endpoints support `?page=1&limit=20` query parameters.

5. **Filtering:** Order lists support `?status=Pending&payment=Completed&date=today` filters.
