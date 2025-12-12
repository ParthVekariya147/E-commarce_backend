# E-Commerce Backend API Documentation

This document lists all available API endpoints, their methods, required permissions, and request payloads.

## Base URL
`http://localhost:5000/api`

---

## 1. Authentication & User Management

### Register User
- **Endpoint**: `/users/register`
- **Method**: `POST`
- **Access**: Public
- **Body (JSON)**:
  ```json
  {
    "name": "John Doe",          // Required
    "email": "john@example.com", // Required (Unique)
    "password": "securepassword",// Required
    "phone": "9876543210"        // Required (Unique)
  }
  ```

### Login User
- **Endpoint**: `/users/login`
- **Method**: `POST`
- **Access**: Public
- **Body (JSON)**:
  ```json
  {
    "identifier": "john@example.com", // Required (Email OR Phone)
    "password": "securepassword"      // Required
  }
  ```

### Get User Profile
- **Endpoint**: `/users/profile`
- **Method**: `GET`
- **Access**: User (Logged In)

### Update User Profile
- **Endpoint**: `/users/profile`
- **Method**: `PUT`
- **Access**: User
- **Body (JSON)**:
  ```json
  {
    "name": "John Updated",       // Optional
    "phone": "9999999999",        // Optional
    "currentPassword": "oldpass", // Required only if changing password
    "newPassword": "newpass"      // Optional
  }
  ```

### Manage Addresses
- **Get Addresses**: `GET /users/profile/addresses` (Access: User)
- **Add Address**: `POST /users/profile/addresses` (Access: User)
  - **Body**:
    ```json
    {
      "label": "Home",              // Optional
      "addressLine1": "123 Main St",// Required
      "addressLine2": "Apt 4B",     // Optional
      "city": "Ahmedabad",          // Required
      "state": "Gujarat",           // Optional
      "country": "India",           // Required
      "postalCode": "380001",       // Optional
      "phone": "9876543210",        // Optional
      "isDefault": true             // Optional
    }
    ```
- **Update Address**: `PUT /users/address` (Same body as Add, plus `id` field)
- **Delete Address**: `DELETE /users/address/:id`

### Password Management
- **Forgot Password**: `POST /users/forgot-password` (Body: `{"email": "..."}`)
- **Reset Password**: `POST /users/reset-password/:token` (Body: `{"password": "..."}`)

---

## 2. Products & Categories

### Products
- **List Products**: `GET /products`
- **Get Product**: `GET /products/:id`
- **Search**: `GET /products/search?q=keyword`
- **Filter by Category**: `GET /products/category/:categorySlug`

### Product Reviews (NEW)
- **Get Reviews**: `GET /products/:id/reviews` (Public)
- **Add Review**: `POST /products/:id/reviews` (User)
  - **Body**:
    ```json
    {
      "rating": 5,                 // Required (1-5)
      "comment": "Great product!"  // Required
    }
    ```

### Product Admin (Requires Admin)
- **Create Product**: `POST /products/create`
- **Update Product**: `PUT /products/update/:id`
- **Delete Product**: `DELETE /products/delete/:id`

### Categories
- **List Categories**: `GET /categories`
- **Create Category**: `POST /categories` (Admin, Multipart for Image)
- **Update Category**: `PUT /categories/:id` (Admin)
- **Delete Category**: `DELETE /categories/:id` (Admin)

---

## 3. Cart & Wishlist

### Cart Management
- **Get Cart**: `GET /cart` (User)
- **Add to Cart**: `POST /cart` (User)
  - **Body**: `{"productId": "...", "quantity": 1}`
- **Update Item**: `PUT /cart/item/:itemId` (User, Body: `{"qty": 2}`)
- **Remove Item**: `DELETE /cart/item/:itemId` (User)
- **Clear Cart**: `DELETE /cart` (User)

### Coupons
- **Apply Coupon**: `POST /cart/coupon` (User, Body: `{"code": "WELCOME50"}`)
- **Remove Coupon**: `DELETE /cart/coupon` (User)
- **List Available**: `GET /coupons/available` (User)

### Wishlist (NEW)
- **Get Wishlist**: `GET /wishlist` (User)
- **Toggle Item**: `POST /wishlist` (User)
  - **Body**: `{"productId": "PRODUCT_ID"}` (Adds if missing, Removes if present)

---

## 4. Orders

### Order Workflow
```
User Places Order → Pending → Admin Confirms → Processing → Shipped → Delivered
                                    ↓
                          Invoice Generated & Email Sent
```

### Place Order
- **Endpoint**: `/orders/createorder`
- **Method**: `POST`
- **Access**: User
- **Body (JSON)**:
  ```json
  {
    "shippingAddressId": "ADDRESS_ID_FROM_PROFILE",
    "paymentMethod": "COD" | "Razorpay" | "GooglePay" | "UPI" | "NetBanking" | "Card",
    "paymentResult": { "id": "TXN123", "status": "Completed" } // Required for online payments
  }
  ```
- **Response**: `"Order placed successfully! Your order will be confirmed within 24 hours."`

### Order History
- **My Orders**: `GET /orders/myorders` (User)
- **Get Order By ID**: `GET /orders/:id` (User - Owner or Admin)
- **All Orders**: `GET /orders/getallorders` (Admin)

### Track Order (NEW)
- **Endpoint**: `GET /orders/:id/track`
- **Access**: User (Owner)
- **Response**:
  ```json
  {
    "orderId": "...",
    "orderStatus": "Processing",
    "trackingId": "AWB123456",
    "estimatedDelivery": "2024-01-15",
    "paymentStatus": "Completed",
    "statusTimeline": [...]
  }
  ```

---

## 5. Banners

- **Get Active Banners**: `GET /banners` (Public)
- **Create Banner**: `POST /banners` (Admin)
  - **Body**: `{"title": "Sale", "image": "url", "isActive": true}`
- **Delete Banner**: `DELETE /banners/:id` (Admin)

---

## 6. Admin Panel

### Authentication
- **Register Admin**: `POST /admin/register`
- **Login Admin**: `POST /admin/login`

### Dashboard
- **Stats**: `GET /admin/dashboard/stats`
- **Sales Chart**: `GET /admin/dashboard/sales-chart`
- **Recent Orders**: `GET /admin/orders/recent`
- **Low Stock**: `GET /admin/products/low-stock`
- **Export Sales Report**: `GET /admin/reports/sales` (Downloads CSV)

### Order Management (ENHANCED)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/admin/orders` | List all orders (with filters: `?status=Pending&payment=Completed`) |
| GET | `/admin/orders/:orderId` | Get order details |
| PUT | `/admin/orders/:orderId/confirm` | **Confirm pending order** → Generates invoice & sends email |
| PUT | `/admin/orders/:orderId/status` | Update status with tracking info |
| PUT | `/admin/orders/:orderId/cancel` | Cancel order & restock products |
| GET | `/admin/orders/:orderId/invoice` | Download invoice PDF |
| GET | `/admin/orders/:orderId/invoice/view` | **View invoice data as JSON** (for preview) |
| POST | `/admin/orders/:orderId/invoice/regenerate` | **Regenerate invoice PDF** |

#### Confirm Order
- **Endpoint**: `PUT /admin/orders/:orderId/confirm`
- **Access**: Admin
- **Description**: Confirms a pending order, generates invoice PDF, and sends confirmation email to customer.

#### Update Status with Tracking
- **Endpoint**: `PUT /admin/orders/:orderId/status`
- **Body**:
  ```json
  {
    "status": "Shipped",
    "trackingId": "AWB123456789",
    "estimatedDelivery": "2024-01-15"
  }
  ```

### User Management
- **List Users**: `GET /users` (Admin)
- **User Details (360 View)**: `GET /admin/users/:userId`
- **Block/Unblock User**: `PUT /admin/users/:userId/block`

### Coupon Management
- **Create Coupon**: `POST /coupons` (Admin)
- **List Coupons**: `GET /coupons` (Admin)
- **Delete Coupon**: `DELETE /coupons/:id` (Admin)

---

## 7. Contact Support

- **Submit Message**: `POST /contact` (Public)
  - **Body**: `{"name": "...", "email": "...", "message": "..."}`
- **List Messages**: `GET /contact` (Admin)
- **Update Status**: `PUT /contact/:id/status` (Admin, Body: `{"status": "Resolved"}`)
