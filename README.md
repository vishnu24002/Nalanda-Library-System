# Nalanda Library Management System

A comprehensive backend system for library management with REST and GraphQL APIs.

## 🛠 Tech Stack

| Category | Technology |
|----------|------------|
| **Runtime** | Node.js |
| **Framework** | Express.js 5.x |
| **Database** | MongoDB (Mongoose ODM) |
| **GraphQL** | Apollo Server |
| **Authentication** | JWT (jsonwebtoken) |
| **Password Hashing** | bcryptjs (salt rounds: 12) |
| **Validation** | express-validator |

## 📁 Project Structure

```
nalanda-library/
├── server.js              # Entry point
├── src/
│   ├── app.js             # Express app configuration
│   ├── config/            # Database configuration
│   ├── controllers/       # Route handlers
│   │   ├── authController.js
│   │   ├── bookController.js
│   │   └── borrowController.js
│   ├── models/            # MongoDB schemas
│   │   ├── User.js
│   │   ├── Book.js
│   │   └── Borrowing.js
│   ├── routes/            # API routes
│   │   ├── auth.js
│   │   ├── books.js
│   │   └── borrowing.js
│   ├── middleware/        # Auth & error middleware
│   ├── graphql/           # GraphQL schema & resolvers
│   └── utils/
│       └── jwt.js         # JWT token utilities
└── package.json
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file in the root directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/nalanda
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-refresh-secret-key
JWT_REFRESH_EXPIRES_IN=30d
```

### 3. Start MongoDB
Ensure MongoDB is running locally or update `MONGODB_URI` to point to your MongoDB instance.

### 4. Run the Server
```bash
# Development
npm run dev

# Production
npm start
```

The server will start at `http://localhost:5000`

## 🔐 Authentication

### JWT Token Flow
1. User registers/logs in → receives JWT token
2. Include token in `Authorization` header: `Bearer <token>`
3. Token expires after 7 days (configurable)

### Password Security
- Passwords hashed with bcryptjs (12 salt rounds)
- Passwords never returned in API responses
- Uses `select: false` in Mongoose schema

## 📡 REST API Endpoints

### Authentication
| Endpoint | Method | Access | Description |
|----------|--------|--------|-------------|
| `/api/auth/register` | POST | Public | Register new user |
| `/api/auth/login` | POST | Public | Login user |
| `/api/auth/me` | GET | Auth | Get current user profile |

### Books
| Endpoint | Method | Access | Description |
|----------|--------|--------|-------------|
| `/api/books` | GET | Public | List all books (paginated) |
| `/api/books/:id` | GET | Public | Get single book |
| `/api/books` | POST | Admin | Add new book |
| `/api/books/:id` | PUT | Admin | Update book |
| `/api/books/:id` | DELETE | Admin | Delete book |

### Borrowing
| Endpoint | Method | Access | Description |
|----------|--------|--------|-------------|
| `/api/borrow/borrow/:bookId` | POST | Member | Borrow a book |
| `/api/borrow/return/:bookId` | POST | Member | Return a book |
| `/api/borrow/history` | GET | Member | Get borrowing history |

### Reports (Admin Only)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/borrow/reports/most-borrowed` | GET | Most borrowed books |
| `/api/borrow/reports/active-members` | GET | Most active members |
| `/api/borrow/reports/availability` | GET | Book availability status |

## 🔮 GraphQL API

Access the GraphQL Playground at: `http://localhost:5000/graphql`

### Sample Queries
```graphql
# Get all books (note: books returns BooksResponse with nested books array)
query {
  books {
    books {
      id
      title
      author
      availableCopies
    }
    pagination {
      currentPage
      totalPages
      totalCount
    }
  }
}

# Get a single book by ID
query {
  book(id: "your-book-id") {
    id
    title
    author
    availableCopies
  }
}

# Get user's borrowing history (requires auth)
query {
  borrowHistory {
    records {
      book {
        title
      }
      borrowDate
      returnDate
      status
    }
  }
}
```

## 👥 User Roles

| Role | Permissions |
|------|-------------|
| **Admin** | Full access: manage books, view reports, manage users |
| **Member** | Borrow/return books, view own history |


