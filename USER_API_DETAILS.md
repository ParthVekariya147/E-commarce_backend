# 📄 USER APIs - Detailed Documentation

> **Base URL:** `http://localhost:5000/api/users`  
> **Content-Type:** `application/json`

---

## 📋 Table of Contents

1. [Register User](#1-register-user)
2. [Login User](#2-login-user)
3. [Forgot Password](#3-forgot-password)
4. [Reset Password](#4-reset-password)
5. [Get User Profile](#5-get-user-profile)
6. [Update User Profile](#6-update-user-profile)
7. [Get User Addresses](#7-get-user-addresses)
8. [Add New Address](#8-add-new-address)
9. [Update Address](#9-update-address)
10. [Delete Address](#10-delete-address)

---

## 1. Register User

**Endpoint:** `POST /api/users/register`  
**Auth:** 🌐 Public

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | ✅ Yes | User's full name |
| `email` | string | ✅ Yes | Valid email address (must be unique) |
| `password` | string | ✅ Yes | Password (min 6 characters) |
| `phone` | string | ✅ Yes | Mobile number (must be unique) |

### Example Request

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "phone": "9876543210"
}
```

### Success Response (201)

```json
{
  "message": "User registered successfully!"
}
```

### Error Responses

| Status | Message |
|--------|---------|
| 400 | Email already exists |
| 400 | Phone number already exists |
| 500 | Server Error |

---

## 2. Login User

**Endpoint:** `POST /api/users/login`  
**Auth:** 🌐 Public

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `identifier` | string | ✅ Yes | Email OR Phone number |
| `password` | string | ✅ Yes | User's password |

### Example Request (with Email)

```json
{
  "identifier": "john@example.com",
  "password": "password123"
}
```

### Example Request (with Phone)

```json
{
  "identifier": "9876543210",
  "password": "password123"
}
```

### Success Response (200)

```json
{
  "message": "Login Successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "64abc123def456...",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210"
  }
}
```

### Error Responses

| Status | Message |
|--------|---------|
| 400 | Invalid Credentials |
| 403 | Your account is blocked. Please contact admin. |
| 404 | User not found (Check Email or Mobile) |

---

## 3. Forgot Password

**Endpoint:** `POST /api/users/forgot-password`  
**Auth:** 🌐 Public  
**Rate Limited:** Yes (to prevent abuse)

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `email` | string | ✅ Yes | Registered email address |

### Example Request

```json
{
  "email": "john@example.com"
}
```

### Success Response (200)

```json
{
  "message": "If an account exists for that email, a reset link with OTP has been sent."
}
```

> **Note:** This API always returns success to prevent email enumeration attacks.

---

## 4. Reset Password

**Endpoint:** `POST /api/users/reset-password/:token`  
**Auth:** 🌐 Public

### URL Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `token` | string | ✅ Yes | Reset token from email link |

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `otp` | string | ✅ Yes | 6-digit OTP sent to email |
| `newPassword` | string | ✅ Yes | New password (min 6 characters) |

### Example Request

```
POST /api/users/reset-password/abc123xyz789...
```

```json
{
  "otp": "123456",
  "newPassword": "newSecurePassword123"
}
```

### Success Response (200)

```json
{
  "message": "Password reset successful. You can now log in."
}
```

### Error Responses

| Status | Message |
|--------|---------|
| 400 | Token missing |
| 400 | Please provide the OTP sent to your email |
| 400 | Please provide a new password (min 6 characters) |
| 400 | Token or OTP is invalid or has expired |

---

## 5. Get User Profile

**Endpoint:** `GET /api/users/profile`  
**Auth:** 👤 User (Bearer Token Required)

### Headers

```
Authorization: Bearer <JWT_TOKEN>
```

### Success Response (200)

```json
{
  "id": "64abc123def456...",
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "role": "user",
  "address": [
    {
      "_id": "64xyz789...",
      "label": "Home",
      "addressLine1": "123 Main Street",
      "addressLine2": "Apt 4B",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "postalCode": "400001",
      "phone": "9876543210",
      "isDefault": true
    }
  ]
}
```

---

## 6. Update User Profile

**Endpoint:** `PUT /api/users/profile`  
**Auth:** 👤 User (Bearer Token Required)

### Headers

```
Authorization: Bearer <JWT_TOKEN>
```

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | string | ❌ Optional | New name |
| `phone` | string | ❌ Optional | New phone number |
| `currentPassword` | string | ⚠️ Required if changing password | Current password |
| `newPassword` | string | ❌ Optional | New password |

### Example Request (Update Name & Phone)

```json
{
  "name": "John Smith",
  "phone": "9999888877"
}
```

### Example Request (Change Password)

```json
{
  "currentPassword": "oldPassword123",
  "newPassword": "newSecurePassword456"
}
```

### Success Response (200)

```json
{
  "id": "64abc123def456...",
  "name": "John Smith",
  "email": "john@example.com",
  "phone": "9999888877",
  "message": "Your profile has been updated successfully!✅"
}
```

### Error Responses

| Status | Message |
|--------|---------|
| 400 | To change your password, please enter your current password |
| 400 | New password cannot be the same as the current password |
| 400 | Your current password is incorrect |
| 404 | User not found |

---

## 7. Get User Addresses

**Endpoint:** `GET /api/users/profile/addresses`  
**Auth:** 👤 User (Bearer Token Required)

### Headers

```
Authorization: Bearer <JWT_TOKEN>
```

### Success Response (200)

```json
[
  {
    "_id": "64xyz789...",
    "label": "Home",
    "addressLine1": "123 Main Street",
    "addressLine2": "Apt 4B",
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India",
    "postalCode": "400001",
    "phone": "9876543210",
    "isDefault": true,
    "createdAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z"
  },
  {
    "_id": "64abc456...",
    "label": "Office",
    "addressLine1": "456 Business Park",
    "city": "Surat",
    "state": "Gujarat",
    "country": "India",
    "postalCode": "395001",
    "isDefault": false
  }
]
```

---

## 8. Add New Address

**Endpoint:** `POST /api/users/profile/addresses`  
**Auth:** 👤 User (Bearer Token Required)

### Headers

```
Authorization: Bearer <JWT_TOKEN>
```

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `label` | string | ❌ Optional | Address label (e.g., "Home", "Office") |
| `addressLine1` | string | ✅ Yes | Street address line 1 |
| `addressLine2` | string | ❌ Optional | Street address line 2 |
| `city` | string | ✅ Yes | City name |
| `state` | string | ❌ Optional | State/Province |
| `country` | string | ✅ Yes | Country name |
| `postalCode` | string | ❌ Optional | Postal/ZIP code |
| `phone` | string | ❌ Optional | Contact phone for this address |
| `isDefault` | boolean | ❌ Optional | Set as default address (default: false) |

### Example Request

```json
{
  "label": "Home",
  "addressLine1": "123 Main Street",
  "addressLine2": "Flat 5A",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "postalCode": "400001",
  "phone": "9876543210",
  "isDefault": true
}
```

### Success Response (200)

```json
{
  "message": "Address added successfully",
  "addresses": [
    {
      "_id": "64xyz789...",
      "label": "Home",
      "addressLine1": "123 Main Street",
      "addressLine2": "Flat 5A",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "postalCode": "400001",
      "phone": "9876543210",
      "isDefault": true
    }
  ]
}
```

### Error Responses

| Status | Message |
|--------|---------|
| 400 | addressLine1, city and country are required |
| 401 | Not authenticated |
| 404 | User not found |

---

## 9. Update Address

**Endpoint:** `PUT /api/users/address`  
**Auth:** 👤 User (Bearer Token Required)

### Headers

```
Authorization: Bearer <JWT_TOKEN>
```

### Request Body

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | ✅ Yes | Address ID to update |
| `label` | string | ❌ Optional | New label |
| `addressLine1` | string | ✅ Yes | Street address line 1 |
| `addressLine2` | string | ❌ Optional | Street address line 2 |
| `city` | string | ✅ Yes | City name |
| `state` | string | ❌ Optional | State/Province |
| `country` | string | ✅ Yes | Country name |
| `postalCode` | string | ❌ Optional | Postal/ZIP code |
| `phone` | string | ❌ Optional | Contact phone |
| `isDefault` | boolean | ❌ Optional | Set as default |

### Example Request

```json
{
  "id": "64xyz789...",
  "label": "Home Updated",
  "addressLine1": "456 New Street",
  "city": "Surat",
  "country": "India",
  "postalCode": "395001",
  "isDefault": true
}
```

### Success Response (200)

```json
{
  "message": "Address updated successfully",
  "addresses": [...]
}
```

### Error Responses

| Status | Message |
|--------|---------|
| 400 | addressLine1, city and country are required |
| 404 | Address not found |
| 404 | User not found |

---

## 10. Delete Address

**Endpoint:** `DELETE /api/users/address/:id`  
**Auth:** 👤 User (Bearer Token Required)

### Headers

```
Authorization: Bearer <JWT_TOKEN>
```

### URL Parameters

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | string | ✅ Yes | Address ID to delete |

### Example Request

```
DELETE /api/users/address/64xyz789...
```

### Success Response (200)

```json
{
  "message": "Address removed",
  "addresses": [...]
}
```

> **Note:** If the deleted address was the default, the first remaining address automatically becomes the new default.

### Error Responses

| Status | Message |
|--------|---------|
| 400 | Invalid address id |
| 401 | Not authenticated |
| 404 | Address not found |
| 404 | User not found |

---

## 📌 Quick Reference - Required Fields Summary

| API | Required Fields |
|-----|-----------------|
| Register | `name`, `email`, `password`, `phone` |
| Login | `identifier`, `password` |
| Forgot Password | `email` |
| Reset Password | URL: `token`, Body: `otp`, `newPassword` |
| Update Profile | None (all optional) |
| Add Address | `addressLine1`, `city`, `country` |
| Update Address | `id`, `addressLine1`, `city`, `country` |
| Delete Address | URL: `id` |

---

## 🔐 Authentication Header

For all protected endpoints (👤 User), include:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Token is valid for **1 day** after login.
