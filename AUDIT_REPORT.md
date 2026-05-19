# Codebase Audit Report: API Resilience & Service Layer Refactoring

## 1. Overview of Audit Findings

A thorough audit of the starter codebase has been conducted across all core pages in the application:
- `src/pages/ProductsPage.jsx`
- `src/pages/ProductDetailPage.jsx`
- `src/pages/CartPage.jsx`
- `src/pages/ProfilePage.jsx`

Below is the precise count of specific scattered items contributing to architectural technical debt:

| Component / Page | `fetch()` Calls | Hardcoded API URLs | `localStorage.getItem('auth_token')` Usages |
| :--- | :---: | :---: | :---: |
| **`ProductsPage.jsx`** | 3 | 4 | 1 |
| **`ProductDetailPage.jsx`** | 4 | 4 | 2 |
| **`CartPage.jsx`** | 3 | 3 | 1 |
| **`ProfilePage.jsx`** | 2 | 2 | 1 |
| **Totals** | **12** | **13** | **5** |

> [!NOTE]
> Out of the **13** hardcoded API URLs, **12** are used directly in active `fetch` parameter strings, and **1** is declared as an unused `const BASE_URL` on line 9 of `ProductsPage.jsx`.

---

## 2. Detailed Findings by File

### A. `src/pages/ProductsPage.jsx`
- **`fetch()` Calls (3):**
  1. `fetch('https://fakestoreapi.com/products')` (Line 32) - Fetches the list of products on mount.
  2. `fetch('https://fakestoreapi.com/products/categories')` (Line 49) - Fetches the product categories on mount.
  3. `fetch('https://fakestoreapi.com/carts', ...)` (Line 59) - Sends a `POST` request to add a tool to the cart.
- **Hardcoded URLs (4):**
  1. `const BASE_URL = 'https://fakestoreapi.com'` (Line 9) - Unused constant definition.
  2. `fetch('https://fakestoreapi.com/products')` (Line 32)
  3. `fetch('https://fakestoreapi.com/products/categories')` (Line 49)
  4. `fetch('https://fakestoreapi.com/carts', ...)` (Line 59)
- **Token Retrievals (1):**
  1. `const token = localStorage.getItem('auth_token')` (Line 57) - Extracted inside `handleAddToCart`.

---

### B. `src/pages/ProductDetailPage.jsx`
- **`fetch()` Calls (4):**
  1. `fetch(\`https://fakestoreapi.com/products/\${id}\`)` (Line 30) - Fetches single product details on mount/ID change.
  2. `fetch(\`https://fakestoreapi.com/products/category/\${enriched.category}\`)` (Line 40) - Nested inside the product detail resolution to fetch related items.
  3. `fetch('https://fakestoreapi.com/carts', ...)` (Line 57) - Adds tool to cart.
  4. `fetch('https://fakestoreapi.com/users', ...)` (Line 77) - Submits review/rating to fake users endpoint.
- **Hardcoded URLs (4):**
  1. `fetch(\`https://fakestoreapi.com/products/\${id}\`)` (Line 30)
  2. `fetch(\`https://fakestoreapi.com/products/category/\${enriched.category}\`)` (Line 40)
  3. `fetch('https://fakestoreapi.com/carts', ...)` (Line 57)
  4. `fetch('https://fakestoreapi.com/users', ...)` (Line 77)
- **Token Retrievals (2):**
  1. `const token = localStorage.getItem('auth_token')` (Line 55) - Inside `handleAddToCart`.
  2. `const token = localStorage.getItem('auth_token')` (Line 75) - Inside `handleReview`.

---

### C. `src/pages/CartPage.jsx`
- **`fetch()` Calls (3):**
  1. `fetch(\`https://fakestoreapi.com/carts/user/1\`)` (Line 13) - Fetches the list of carts for the user on mount.
  2. `fetch(\`https://fakestoreapi.com/products/\${item.productId}\`)` (Line 25) - Inside `Promise.all()` to resolve product metadata for items inside the user's cart.
  3. `fetch(\`https://fakestoreapi.com/carts/\${cart.id}\`, ...)` (Line 43) - Deletes an item from the cart.
- **Hardcoded URLs (3):**
  1. `fetch(\`https://fakestoreapi.com/carts/user/1\`)` (Line 13)
  2. `fetch(\`https://fakestoreapi.com/products/\${item.productId}\`)` (Line 25)
  3. `fetch(\`https://fakestoreapi.com/carts/\${cart.id}\`, ...)` (Line 43)
- **Token Retrievals (1):**
  1. `const token = localStorage.getItem('auth_token')` (Line 41) - Inside `handleRemove`.

---

### D. `src/pages/ProfilePage.jsx`
- **`fetch()` Calls (2):**
  1. `fetch(\`https://fakestoreapi.com/users/1\`)` (Line 15) - Fetches user detail.
  2. `fetch(\`https://fakestoreapi.com/users/1\`, ...)` (Line 41) - Updates user profile details via `PUT`.
- **Hardcoded URLs (2):**
  1. `fetch(\`https://fakestoreapi.com/users/1\`)` (Line 15)
  2. `fetch(\`https://fakestoreapi.com/users/1\`, ...)` (Line 41)
- **Token Retrievals (1):**
  1. `const token = localStorage.getItem('auth_token')` (Line 39) - Inside `handleSave`.

---

## 3. Root Architectural Problems & Consequences

The current codebase is highly fragile, hard to extend, and prone to silent failures. Below are the key architectural flaws and their impact:

### 1. Hardcoded API Base URLs (No Single Source of Truth)
- **Problem:** The API base URL (`https://fakestoreapi.com`) is hardcoded across all pages 12 separate times.
- **Consequence:** If the API endpoints shift to a new host (e.g., staging vs. production environment, or changing the domain name), we must edit every single component manually. This introduces high risk of missing instances, causing runtime breakage.

### 2. Manual Token Extraction and Header Attachment
- **Problem:** Every authentication-needed endpoint manually executes `localStorage.getItem('auth_token')` and builds the `Authorization: Bearer <token>` header on the fly.
- **Consequence:** This duplicates boilerplate code across five separate operations. If the token storage mechanism changes (e.g., moving to HTTP-only cookies or Secure Session Storage) or the authorization scheme changes (e.g., using `Client-ID` or `Token` instead of `Bearer`), we must modify all of these handlers. It also risks omitting credentials when adding future API features.

### 3. Highly Inconsistent Error Handling
- **Problem:** Error resolution ranges from checking `.ok` statuses to entirely neglecting them:
  - `ProductsPage.jsx` checks `res.ok` for products, but ignores it for categories and silently console-logs the catch error, leaving the categories state empty.
  - `ProductDetailPage.jsx` uses nested `.then` statements and relies on `window.alert()` to report errors to users.
  - `CartPage.jsx` silently handles issues with a generic hardcoded string without error tracing.
  - `ProfilePage.jsx` manually parses the error message string `err.message.includes('401')` or `res.status === 401` to determine session expiration.
- **Consequence:** It is impossible to monitor, track, or globally intercept failures (like auth expiration). Users get a disjointed, inconsistent UX with silent bugs or crude native browser alerts.

### 4. Promise Hell and Spaghetti Data Fetching
- **Problem:** `ProductDetailPage.jsx` and `CartPage.jsx` make serial and parallel fetches directly nested inside React component lifecycles. For example:
  - `ProductDetailPage.jsx` fetches a product, and inside its `.then` handler, initiates another fetch to fetch related items by category, making a nested chain.
  - `CartPage.jsx` fetches the user's cart, and inside its `.then` handler, runs an asynchronous `Promise.all` mapping over the array of products to fetch metadata for each.
- **Consequence:** These nested async lifecycles tie UI components tightly to the backend schema's structural limitations. It increases component render complexity and makes unit testing of page logic highly tedious since you must mock global `fetch` many times over.

### 5. Copied Business Logic (Code Duplication)
- **Problem:** The data `enrich()` mapper function is identical in both `ProductsPage.jsx` and `ProductDetailPage.jsx`.
- **Consequence:** Any change in product type mapping, stars generation, or download counts requires updates in multiple files, increasing the risk of code divergence.
