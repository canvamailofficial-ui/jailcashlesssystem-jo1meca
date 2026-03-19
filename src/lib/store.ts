export type UserRole = 'pdl' | 'officer' | 'admin'

export interface BJMPUser {
  id: string
  role: UserRole
  name: string
  idNumber: string
  cellBlock?: string
  rank?: string
  offense?: string
  age?: number
  balance: number
  createdAt: string
  isActive: boolean
}

export interface Product {
  id: string
  name: string
  category: string
  price: number
  stock: number
  description?: string
  isActive: boolean
}

export type TransactionType = 'purchase' | 'cash-in' | 'withdrawal' | 'transfer'

export interface TransactionItem {
  productId: string
  productName: string
  quantity: number
  price: number
}

export interface Transaction {
  id: string
  type: TransactionType
  userId: string
  userName: string
  amount: number
  balanceBefore: number
  balanceAfter: number
  items?: TransactionItem[]
  description: string
  processedBy: string
  timestamp: string
}

const USERS_KEY = 'bjmp_users'
const PRODUCTS_KEY = 'bjmp_products'
const TRANSACTIONS_KEY = 'bjmp_transactions'

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2)
}

const DEFAULT_PRODUCTS: Product[] = [
  { id: generateId(), name: 'Rice (1kg)', category: 'Food', price: 50, stock: 100, isActive: true },
  { id: generateId(), name: 'Canned Sardines', category: 'Food', price: 25, stock: 200, isActive: true },
  { id: generateId(), name: 'Instant Noodles', category: 'Food', price: 15, stock: 300, isActive: true },
  { id: generateId(), name: 'Soap', category: 'Hygiene', price: 30, stock: 150, isActive: true },
  { id: generateId(), name: 'Toothpaste', category: 'Hygiene', price: 45, stock: 100, isActive: true },
  { id: generateId(), name: 'Shampoo Sachet', category: 'Hygiene', price: 10, stock: 500, isActive: true },
  { id: generateId(), name: 'Bottled Water (500ml)', category: 'Beverage', price: 20, stock: 200, isActive: true },
  { id: generateId(), name: 'Coffee Sachet', category: 'Beverage', price: 8, stock: 400, isActive: true },
  { id: generateId(), name: 'Ballpen', category: 'Supplies', price: 12, stock: 100, isActive: true },
  { id: generateId(), name: 'Notebook', category: 'Supplies', price: 35, stock: 80, isActive: true },
]

const DEFAULT_USERS: BJMPUser[] = [
  {
    id: 'admin-001',
    role: 'admin',
    name: 'System Administrator',
    idNumber: 'ADMIN-001',
    balance: 0,
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: generateId(),
    role: 'officer',
    name: 'Insp. Juan dela Cruz',
    idNumber: 'BJMP-OFF-001',
    rank: 'Inspector',
    balance: 0,
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: generateId(),
    role: 'pdl',
    name: 'Pedro Santos',
    idNumber: 'PDL-2024-001',
    cellBlock: 'Block A',
    offense: 'Drug-related',
    age: 32,
    balance: 500,
    createdAt: new Date().toISOString(),
    isActive: true,
  },
  {
    id: generateId(),
    role: 'pdl',
    name: 'Maria Garcia',
    idNumber: 'PDL-2024-002',
    cellBlock: 'Block B',
    offense: 'Theft',
    age: 28,
    balance: 250,
    createdAt: new Date().toISOString(),
    isActive: true,
  },
]

function initializeData() {
  if (!localStorage.getItem(PRODUCTS_KEY)) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS))
  }
  if (!localStorage.getItem(USERS_KEY)) {
    localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS))
  }
  if (!localStorage.getItem(TRANSACTIONS_KEY)) {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify([]))
  }
}

// Users
export function getUsers(): BJMPUser[] {
  initializeData()
  return JSON.parse(localStorage.getItem(USERS_KEY) || '[]')
}

export function getUserById(id: string): BJMPUser | undefined {
  return getUsers().find((u) => u.id === id)
}

export function saveUser(user: BJMPUser): void {
  const users = getUsers()
  const idx = users.findIndex((u) => u.id === user.id)
  if (idx >= 0) {
    users[idx] = user
  } else {
    users.push(user)
  }
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function createUser(data: Omit<BJMPUser, 'id' | 'createdAt'>): BJMPUser {
  const user: BJMPUser = {
    ...data,
    id: generateId(),
    createdAt: new Date().toISOString(),
  }
  saveUser(user)
  return user
}

export function deleteUser(id: string): void {
  const users = getUsers().filter((u) => u.id !== id)
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

// Products
export function getProducts(): Product[] {
  initializeData()
  return JSON.parse(localStorage.getItem(PRODUCTS_KEY) || '[]')
}

export function saveProduct(product: Product): void {
  const products = getProducts()
  const idx = products.findIndex((p) => p.id === product.id)
  if (idx >= 0) {
    products[idx] = product
  } else {
    products.push(product)
  }
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products))
}

export function createProduct(data: Omit<Product, 'id'>): Product {
  const product: Product = { ...data, id: generateId() }
  saveProduct(product)
  return product
}

export function deleteProduct(id: string): void {
  const products = getProducts().filter((p) => p.id !== id)
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products))
}

// Transactions
export function getTransactions(): Transaction[] {
  initializeData()
  return JSON.parse(localStorage.getItem(TRANSACTIONS_KEY) || '[]')
}

export function addTransaction(txn: Omit<Transaction, 'id' | 'timestamp'>): Transaction {
  const transactions = getTransactions()
  const newTxn: Transaction = {
    ...txn,
    id: generateId(),
    timestamp: new Date().toISOString(),
  }
  transactions.unshift(newTxn)
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions))
  return newTxn
}

export function getUserTransactions(userId: string): Transaction[] {
  return getTransactions().filter((t) => t.userId === userId)
}

// Balance operations
export function cashIn(userId: string, amount: number, processedBy: string): Transaction | null {
  const user = getUserById(userId)
  if (!user) return null
  const balanceBefore = user.balance
  user.balance += amount
  saveUser(user)
  return addTransaction({
    type: 'cash-in',
    userId,
    userName: user.name,
    amount,
    balanceBefore,
    balanceAfter: user.balance,
    description: `Cash-in of ₱${amount.toFixed(2)}`,
    processedBy,
  })
}

export function withdrawal(userId: string, amount: number, processedBy: string): Transaction | null {
  const user = getUserById(userId)
  if (!user || user.balance < amount) return null
  const balanceBefore = user.balance
  user.balance -= amount
  saveUser(user)
  return addTransaction({
    type: 'withdrawal',
    userId,
    userName: user.name,
    amount,
    balanceBefore,
    balanceAfter: user.balance,
    description: `Withdrawal of ₱${amount.toFixed(2)}`,
    processedBy,
  })
}

export function purchaseItems(
  userId: string,
  items: TransactionItem[],
  processedBy: string,
): Transaction | null {
  const user = getUserById(userId)
  if (!user) return null
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  if (user.balance < total) return null

  // Deduct stock
  const products = getProducts()
  for (const item of items) {
    const prod = products.find((p) => p.id === item.productId)
    if (prod) {
      prod.stock -= item.quantity
    }
  }
  localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products))

  const balanceBefore = user.balance
  user.balance -= total
  saveUser(user)

  return addTransaction({
    type: 'purchase',
    userId,
    userName: user.name,
    amount: total,
    balanceBefore,
    balanceAfter: user.balance,
    items,
    description: `Purchase: ${items.map((i) => i.productName).join(', ')}`,
    processedBy,
  })
}

// Stats
export function getFacilityStats() {
  const users = getUsers()
  const pdls = users.filter((u) => u.role === 'pdl')
  const officers = users.filter((u) => u.role === 'officer')
  const totalLiquidity = users.reduce((sum, u) => sum + u.balance, 0)
  const transactions = getTransactions()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayTxns = transactions.filter((t) => new Date(t.timestamp) >= todayStart)
  const todayCashIn = todayTxns
    .filter((t) => t.type === 'cash-in')
    .reduce((sum, t) => sum + t.amount, 0)
  const todayPurchases = todayTxns
    .filter((t) => t.type === 'purchase')
    .reduce((sum, t) => sum + t.amount, 0)

  return {
    totalPDLs: pdls.length,
    activePDLs: pdls.filter((u) => u.isActive).length,
    totalOfficers: officers.length,
    totalLiquidity,
    totalTransactions: transactions.length,
    todayCashIn,
    todayPurchases,
  }
}
