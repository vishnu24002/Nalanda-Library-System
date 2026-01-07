const { gql } = require('apollo-server-express');

const typeDefs = gql`
  # Enums
  enum Role {
    Admin
    Member
  }

  enum Genre {
    Fiction
    NonFiction
    Science
    Technology
    History
    Biography
    Fantasy
    Mystery
    Romance
    SelfHelp
    Other
  }

  enum BorrowStatus {
    borrowed
    returned
  }

  # Types
  type User {
    id: ID!
    name: String!
    email: String!
    role: Role!
    createdAt: String!
    updatedAt: String!
  }

  type Book {
    id: ID!
    title: String!
    author: String!
    ISBN: String!
    publicationDate: String!
    genre: String!
    numberOfCopies: Int!
    availableCopies: Int!
    createdAt: String!
    updatedAt: String!
  }

  type BorrowingRecord {
    id: ID!
    user: User!
    book: Book!
    borrowDate: String!
    dueDate: String!
    returnDate: String
    status: BorrowStatus!
    createdAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Pagination {
    currentPage: Int!
    totalPages: Int!
    totalCount: Int!
    hasNext: Boolean!
    hasPrev: Boolean!
  }

  type BooksResponse {
    books: [Book!]!
    pagination: Pagination!
  }

  type BorrowHistoryResponse {
    records: [BorrowingRecord!]!
    pagination: Pagination!
  }

  # Reports
  type MostBorrowedBook {
    bookId: ID!
    title: String!
    author: String!
    ISBN: String!
    genre: String!
    borrowCount: Int!
  }

  type ActiveMember {
    userId: ID!
    name: String!
    email: String!
    totalBorrows: Int!
    currentlyBorrowed: Int!
  }

  type AvailabilitySummary {
    totalBooks: Int!
    totalCopies: Int!
    availableCopies: Int!
    borrowedCopies: Int!
    utilizationRate: Float!
  }

  type GenreBreakdown {
    genre: String!
    count: Int!
    totalCopies: Int!
    availableCopies: Int!
  }

  type AvailabilityReport {
    summary: AvailabilitySummary!
    genreBreakdown: [GenreBreakdown!]!
  }

  # Input Types
  input RegisterInput {
    name: String!
    email: String!
    password: String!
    role: Role
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input AddBookInput {
    title: String!
    author: String!
    ISBN: String!
    publicationDate: String!
    genre: String!
    numberOfCopies: Int!
  }

  input UpdateBookInput {
    title: String
    author: String
    ISBN: String
    publicationDate: String
    genre: String
    numberOfCopies: Int
  }

  input BookFilterInput {
    genre: String
    author: String
    search: String
  }

  # Queries
  type Query {
    # User queries
    me: User

    # Book queries
    books(page: Int, limit: Int, filter: BookFilterInput): BooksResponse!
    book(id: ID!): Book

    # Borrowing queries
    borrowHistory(page: Int, limit: Int, status: BorrowStatus): BorrowHistoryResponse!

    # Reports (Admin only)
    mostBorrowedBooks(limit: Int): [MostBorrowedBook!]!
    activeMembers(limit: Int): [ActiveMember!]!
    bookAvailability: AvailabilityReport!
  }

  # Mutations
  type Mutation {
    # Auth mutations
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!

    # Book mutations (Admin only)
    addBook(input: AddBookInput!): Book!
    updateBook(id: ID!, input: UpdateBookInput!): Book!
    deleteBook(id: ID!): Boolean!

    # Borrowing mutations
    borrowBook(bookId: ID!): BorrowingRecord!
    returnBook(bookId: ID!): BorrowingRecord!
  }
`;

module.exports = typeDefs;
