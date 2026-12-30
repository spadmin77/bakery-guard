export type Language = 'en' | 'am' | 'om';

export interface TranslationContent {
  dashboard: string;
  products: string;
  financials: string;
  inventory: string;
  staff: string;
  production: string;
  orders: string;
  expenses: string;
  sales: string;
  stock: string;
  store: string;
  logout: string;
  settings: string;
  welcome: string;
  pending: string;
  confirmed: string;
  approve: string;
  confirm: string;
  cancel: string;
  save: string;
  edit: string;
  delete: string;
  add: string;
  customer: string;
  phone: string;
  qty: string;
  price: string;
  total: string;
  date: string;
  deliveryDate: string;
  status: string;
  category: string;
  dailyLog: string;
  search: string;
  description: string;
  notes: string;
  addExpense: string;
  optional: string;
  filter: string;
  all: string;
  history: string;
  recentSubmissions: string;
  logBatch: string;
  orderQueue: string;
  pendingActions: string;
  waitingApproval: string;
  received: string;
  inProgress: string;
  ready: string;
  completed: string;
  startProduction: string;
  markReady: string;
  completeOrder: string;
  confirmBatch: string;
  declineBatch: string;
  decline: string;
  bakeryGuard: string;
  menuPrice: string;
  setUnitPrice: string;
  inventoryStock: string;
  stockManagement: string;
  tag: string;
  uom: string;
  addItem: string;
  editItem: string;
  amountSpent: string;
  enterPin: string;
  loginHint: string;
  allProductionConfirmed: string;
  noOrdersWaiting: string;
  invalidPriceAlert: string;
  availableStock: string;
  currentInventory: string;
  noStock: string;
  totalValue: string;
  perUnit: string;
  removeProductConfirm: string;
  menuEmpty: string;
  defineOfferings: string;
  editStaffName: string;
  item: string;
  unit: string;
  confirmDeleteItem: string;
  changePin: string;
  renameStaffPrompt: string;
  updatePinPrompt: string;
  invalidPinAlert: string;
  hotSells: string;
  deadStock: string;
  todayProduction: string;
  todayCollected: string;
  personalPerformance: string;
  mySales: string;
  myProduction: string;
  rejected: string;
  lockDay: string;
  unlockDay: string;
  dayLocked: string;
  leftovers: string;
  reportLeftovers: string;
  noLeftoversReported: string;
  unsoldProducts: string;
  leftoverValue: string;
  noLeftovers: string;
  error: string;
  syncError: string;
  submitBatch: string;
  businessClosed: string;
  businessOpen: string;
  auditReport: string;
  totalSales: string;
  netProfit: string;
  salesTrends: string;
  breakdown: string;
  moreTransactions: string;
  day: string;
  week: string;
  month: string;
  year: string;
  units: string;
  theme: string;
  light: string;
  dark_theme: string;
  system: string;
  receipt: string;
  saleSuccessful: string;
  print: string;
  customerCopy: string;
  thankYou: string;
  orderNumber: string;
  cleaning: string;
  transport: string;
  utilities: string;
  maintenance: string;
  misc: string;
  preferencesAppInfo: string;
  appearance: string;
  themePreference: string;
  themeSystemHint: string;
  themeManualHint: string;
  account: string;
  userId: string;
  about: string;
  appDescription: string;
  version: string;
  buildDateText: string;
  operational: string;
  copyright: string;
  productMenu: string;
  masterDashboard: string;
  addProduct: string;
  menu: string;
  pinsAccessControl: string;
  administrativeControl: string;
  adminControlDesc: string;
  portal: string;
  liveInsights: string;
  liveSync: string;
  dailyRevenue: string;
  activeStaff: string;
  stockAlerts: string;
  businessClosedDesc: string;
  businessOpenDesc: string;
  startOfDay: string;
  openShop: string;
  closeShop: string;
  performance: string;
  batchApprovalsQueue: string;
  viewAll: string;
  noPendingBatches: string;
  pendingLabel: string;
  businessPerformance: string;
  ledger: string;
  noSales: string;
  noExpenses: string;
  noDescription: string;
  rev: string;
  exp: string;
  by: string;
  craftingExcellence: string;
  enterQuantity: string;
  readyFirstBatch: string;
  efficiencyRedefined: string;
  efficiencyDesc: string;
  addNewProductTitle: string;
  requestNewProductTitle: string;
  egWhiteBread: string;
  addedDirectly: string;
  requestedForApproval: string;
  submitRequest: string;
  ingredient: string;
  packaging: string;
  equipment: string;
  egFlour: string;
  efficiencyNote: string;
  efficiencyNoteDesc: string;
  insufficientStock: string;
  pointOfSale: string;
  selectItemRecordSale: string;
  noAvailableStock: string;
  left: string;
  available: string;
  saleQuantity: string;
  totalAmount: string;
  tooMuch: string;
  sell: string;
  historyLog: string;
  noSalesRecordedToday: string;
  soldBy: string;
  whatFor: string;
  saving: string;
  last30Days: string;
  networkErrorOrders: string;
  networkErrorStatus: string;
  newOrder: string;
  createNewOrder: string;
  product: string;
  selectProduct: string;
  confirmOrder: string;
  deliveryLabel: string;
  awaiting: string;
  noActiveOrders: string;
  today: string;
  tomorrow: string;
  old: string;
  new: string;
  ordersReadyAlert: string;
  pickupPrompt: string;
  notifications: string;
  noNotifications: string;
  markAsRead: string;
  markAllAsRead: string;
  browserNotifications: string;
  enableNotifications: string;
  categoryBread: string;
  categoryPastry: string;
  categoryDrink: string;
  categoryMeals: string;
  categorySnacks: string;
  categoryCookiesBiscuits: string;
  categoryOther: string;
  allCategories: string;
  notificationsEnabledHint: string;
  notificationsDisabledHint: string;
  close: string;
  requestSubmitted: string;
  minStock: string;
  changeRequestApprovals: string;
  priceChange: string;
  oldPrice: string;
  newPrice: string;
  noPendingRequests: string;
  enterSecurePin: string;
  invalidPin: string;
  securityShield: string;
  forgotPin: string;
  bakeryManagementSystem: string;
  syncing: string;
  optimizingMobile: string;
  saveSuccessful: string;
  hide: string;
  showFullBreakdown: string;
  clickToExpand: string;
  waste: string;
  recordWaste: string;
  productionTargets: string;
  setTarget: string;
  actual: string;
  target: string;
  variance: string;
  reason: string;
  remaining: string;
  ownerDashboard: string;
  shopOpen: string;
  shopClosed: string;
  at: string;
  items: string;
  reviewBatches: string;
  pendingApprovals: string;
  noPendingApprovals: string;
  lowStockAlerts: string;
  changeRequests: string;
  noWasteRecorded: string;
  wasteCategory: string;
  spoilage: string;
  damaged: string;
  leftover: string;
  dailyHub: string;
  typeMessage: string;
  send: string;
  hubEmpty: string;
  orderReady: string;
  lowStockAlert: string;
  pettyCash: string;
  addCash: string;
  spendCash: string;
  currentBalance: string;
  inflow: string;
  outflow: string;
  management: string;
  progress: string;
  confirmDeletePhoto: string;
  changePhoto: string;
  deletePhoto: string;
  searchProducts: string;
  searchRequests: string;
  noResults: string;
  addStaff: string;
  reportIssue: string;
  reportIssueDesc: string;
  issueType: string;
  bug: string;
  improvement: string;
  other: string;
  message: string;
  sendReport: string;
  directSale: string;
  orderFulfilled: string;
  awaitingProduction: string;
  productionInProgress: string;
  advancePayment: string;
  remainingBalance: string;
  additionalNote: string;
  paid: string;
  due: string;
  dayLockedFinal: string;
  netInStock: string;
  recordedBy: string;
  productionBatches: string;
  confirmedBatchesSingle: string;
  confirmedBatchesPlural: string;
  manage: string;
  noConfirmedProductionBatches: string;
  transactionSingle: string;
  transactionPlural: string;
  byProduct: string;
  records: string;
  noSalesRecordsPeriod: string;
  deletionWarning: string;
  deleteThisBatch: string;
  deleteThisSale: string;
  etb: string;
}

export const translations: Record<Language, TranslationContent> = {
  en: {
    dashboard: "Dashboard",
    products: "Products",
    financials: "Finances",
    inventory: "Inventory",
    staff: "Staff",
    production: "Production",
    orders: "Orders",
    expenses: "Expenses",
    sales: "Sales",
    stock: "Stock",
    store: "Store",
    logout: "Logout",
    settings: "Settings",
    welcome: "Welcome back",
    pending: "Pending",
    confirmed: "Confirmed",
    approve: "Approve",
    confirm: "Confirm",
    cancel: "Cancel",
    save: "Save",
    edit: "Edit",
    delete: "Delete",
    add: "Add",
    customer: "Customer",
    phone: "Phone",
    qty: "Qty",
    price: "Price",
    total: "Total",
    date: "Date",
    deliveryDate: "Delivery Date",
    status: "Status",
    category: "Category",
    dailyLog: "Daily Log",
    search: "Search...",
    description: "Description",
    notes: "Notes",
    addExpense: "Add Expense",
    optional: "optional",
    filter: "Filter",
    all: "All",
    history: "History",
    recentSubmissions: "Recent submissions",
    logBatch: "Log Batch",
    orderQueue: "Order Queue",
    pendingActions: "Pending Actions",
    waitingApproval: "Waiting for Owner Approval",
    received: "Received",
    inProgress: "In Progress",
    ready: "Ready",
    completed: "Completed",
    startProduction: "Start Production",
    markReady: "Mark Ready",
    completeOrder: "Complete Order",
    confirmBatch: "Confirm Batch",
    declineBatch: "Decline Batch",
    decline: "Decline",
    bakeryGuard: import.meta.env.VITE_BUSINESS_NAME,
    menuPrice: "Menu Price",
    setUnitPrice: "Set Unit Price",
    inventoryStock: "Store Inventory",
    stockManagement: "Stock Management",
    tag: "Tag",
    uom: "UOM",
    addItem: "Add item",
    editItem: "Edit Item",
    amountSpent: "Amount Spent",
    enterPin: "Enter your 4-digit PIN to continue",
    loginHint: "Tap above to enter PIN using your keyboard",
    allProductionConfirmed: "All production batches confirmed!",
    noOrdersWaiting: "No orders waiting for approval.",
    invalidPriceAlert: "Please set a valid price for this order.",
    availableStock: "Available Stock",
    currentInventory: "Current Inventory",
    noStock: "No products in stock.",
    totalValue: "Total Value",
    perUnit: "per unit",
    removeProductConfirm: "Remove this product from the menu?",
    menuEmpty: "Your menu is empty.",
    defineOfferings: "Define offerings & standard prices",
    editStaffName: "Edit Staff Name",
    item: "Item",
    unit: "Unit",
    confirmDeleteItem: "Are you sure you want to delete this item?",
    changePin: "Change PIN Access",
    renameStaffPrompt: "Enter new name for staff member:",
    updatePinPrompt: "Enter new 4-digit PIN:",
    invalidPinAlert: "PIN must be exactly 4 digits.",
    hotSells: "Hot Sells",
    deadStock: "Dead Stock",
    todayProduction: "Batches today",
    todayCollected: "Collected today",
    personalPerformance: "Personal Performance",
    mySales: "Sales today",
    myProduction: "Approved batches",
    rejected: "Rejected",
    lockDay: "Lock day",
    unlockDay: "Unlock day",
    dayLocked: "This day is locked",
    leftovers: "Leftovers",
    reportLeftovers: "Report Leftovers",
    noLeftoversReported: "No leftovers reported for today.",
    unsoldProducts: "Unsold Products",
    leftoverValue: "Unsold Stock Value",
    noLeftovers: "No unsold products recorded for this period.",
    error: "Error",
    syncError: "Production request failed. Please check your internet connection.",
    submitBatch: "Submit Production Batch",
    businessClosed: "Business Closed",
    businessOpen: "Business Open",
    auditReport: "Audit report",
    totalSales: "Total sales",
    netProfit: "Net profit",
    salesTrends: "Sales Trends",
    breakdown: "Breakdown",
    moreTransactions: "more transactions",
    day: "Day",
    week: "Week",
    month: "Month",
    year: "Year",
    units: "units",
    theme: "Theme",
    light: "Light",
    dark_theme: "Dark",
    system: "System",
    receipt: "Receipt",
    saleSuccessful: "Sale Successful",
    print: "Print",
    customerCopy: "Customer Copy",
    thankYou: "Thank you for your business!",
    orderNumber: "Order #",
    cleaning: "Cleaning & Supplies",
    transport: "Transport / Delivery",
    utilities: "Utilities",
    maintenance: "Maintenance",
    misc: "Miscellaneous",
    preferencesAppInfo: "Preferences & App Info",
    appearance: "Appearance",
    themePreference: "Theme Preference",
    themeSystemHint: "The app will automatically match your device's system appearance settings.",
    themeManualHint: "The app will stay in {theme} mode regardless of your system settings.",
    account: "Account",
    userId: "User ID",
    about: "About",
    appDescription: "Professional inventory and sales management for artisan bakeries. Optimized for sub-second reactivity and cross-device sync.",
    version: "Version",
    buildDateText: "Build Date",
    operational: "Operational",
    copyright: "© 2026 SiawaHub • All rights reserved",
    productMenu: "Product Menu",
    masterDashboard: "Master Dashboard",
    addProduct: "Add product",
    menu: "Menu",
    pinsAccessControl: "Account access",
    administrativeControl: "Administrative Control",
    adminControlDesc: "As an Owner, you hold full privileges to rename staff accounts and reset their active PINs immediately.",
    portal: "Portal",
    liveInsights: "Live Insights",
    liveSync: "Live Sync",
    dailyRevenue: "Daily Revenue",
    activeStaff: "Active Staff",
    stockAlerts: "Stock alerts",
    businessClosedDesc: "Day is not yet opened or has been closed. Sales are blocked.",
    businessOpenDesc: "Opened at",
    startOfDay: "Start of Day",
    openShop: "Open Shop",
    closeShop: "Close Shop",
    performance: "Performance",
    batchApprovalsQueue: "Batch Approvals Queue",
    viewAll: "View All",
    noPendingBatches: "There are no pending batches waiting for your approval.",
    pendingLabel: "Pending",
    businessPerformance: "Business Performance Overview",
    ledger: "Ledger",
    noSales: "No sales recorded.",
    noExpenses: "No expenses recorded.",
    noDescription: "No description",
    rev: "Rev:",
    exp: "Exp:",
    by: "by",
    craftingExcellence: "Product Request",
    enterQuantity: "Enter Quantity",
    readyFirstBatch: "Ready for your first batch",
    efficiencyRedefined: "Efficiency Redefined",
    efficiencyDesc: "Click any product above, enter its quantity directly, and add to stock instantly. All entries are synced in real-time.",
    addNewProductTitle: "Add New Product",
    requestNewProductTitle: "Request New Product",
    egWhiteBread: "e.g. White Sugar Bread",
    addedDirectly: "This product will be added directly to the menu.",
    requestedForApproval: "This product will be requested for approval by the owner.",
    submitRequest: "Submit Request",
    ingredient: "Ingredient",
    packaging: "Packaging",
    equipment: "Equipment",
    egFlour: "e.g. Flour",
    efficiencyNote: "Efficiency Note",
    efficiencyNoteDesc: "Your performance is calculated based on direct sales records currently stored in the system.",
    insufficientStock: "Insufficient stock!",
    pointOfSale: "Checkout",
    selectItemRecordSale: "Select Item & Record Sale",
    noAvailableStock: "No available stock to sell.",
    left: "left",
    available: "Available",
    saleQuantity: "Sale Quantity",
    totalAmount: "Total Amount",
    tooMuch: "Too Much!",
    sell: "Sell",
    historyLog: "History Log",
    noSalesRecordedToday: "No sales recorded today.",
    soldBy: "Sold by:",
    whatFor: "What was this expense for?",
    saving: "Saving...",
    last30Days: "Last 30 Days",
    networkErrorOrders: "Network error: Please connect to the internet to add orders.",
    networkErrorStatus: "Network error: Please connect to the internet to update order status.",
    newOrder: "New order",
    createNewOrder: "Create New Order",
    product: "Product",
    selectProduct: "Select product...",
    confirmOrder: "Confirm Order",
    deliveryLabel: "Delivery:",
    awaiting: "Awaiting",
    noActiveOrders: "No orders yet",
    today: "Today",
    tomorrow: "Tomorrow",
    old: "Old",
    new: "New",
    ordersReadyAlert: "orders are ready for pickup!",
    pickupPrompt: "Tap here to see & complete orders",
    notifications: "Notifications",
    noNotifications: "No active notifications",
    markAsRead: "Mark as read",
    markAllAsRead: "Mark all as read",
    browserNotifications: "Browser Notifications",
    enableNotifications: "Enable Notifications",
    categoryBread: "Bread",
    categoryPastry: "Pastry & Cake",
    categoryDrink: "Drinks",
    categoryMeals: "Meals",
    categorySnacks: "Snacks",
    categoryCookiesBiscuits: "Cookies & Biscuits",
    categoryOther: "Other",
    allCategories: "All Categories",
    notificationsEnabledHint: "Browser notifications are enabled. You will receive alerts even when the app is in the background.",
    notificationsDisabledHint: "Enable browser notifications to receive real-time alerts for orders and low stock.",
    close: "Close",
    requestSubmitted: "Request submitted for owner approval",
    minStock: "Min stock",
    changeRequestApprovals: "Change Request Approvals",
    priceChange: "Price Change",
    oldPrice: "Old Price",
    newPrice: "New Price",
    noPendingRequests: "No pending change requests",
    enterSecurePin: "Enter your secure PIN to continue",
    invalidPin: "Invalid PIN",
    securityShield: "Security Shield Active",
    forgotPin: "Forgot your PIN?",
    bakeryManagementSystem: import.meta.env.VITE_BUSINESS_NAME,
    syncing: "Syncing Data...",
    optimizingMobile: "Optimizing your experience on mobile",
    saveSuccessful: "Saved successfully",
    hide: "Hide",
    showFullBreakdown: "Show Full Breakdown",
    clickToExpand: "Click to expand",
    waste: "Waste",
    recordWaste: "Record waste",
    productionTargets: "Targets",
    setTarget: "Set target",
    actual: "Actual",
    target: "Target",
    variance: "Variance",
    reason: "Reason",
    remaining: "Remaining",
    ownerDashboard: "Owner Dashboard",
    shopOpen: "Shop open",
    shopClosed: "Shop closed",
    at: "at",
    items: "items",
    reviewBatches: "Approve or decline batches",
    pendingApprovals: "Approvals",
    noPendingApprovals: "No pending approvals.",
    lowStockAlerts: "Low Stock Alerts",
    changeRequests: "Change Requests",
    noWasteRecorded: "No waste recorded for this period.",
    wasteCategory: "Waste Category",
    spoilage: "Spoilage",
    damaged: "Damaged",
    leftover: "Leftover",
    dailyHub: "Team chat",
    typeMessage: "Type a message...",
    send: "Send",
    hubEmpty: "Start a conversation with your team.",
    orderReady: "Order Ready",
    lowStockAlert: "Low Stock Alert",
    pettyCash: "Petty Cash",
    addCash: "Add cash",
    spendCash: "Spend cash",
    currentBalance: "Current Balance",
    inflow: "Inflow",
    outflow: "Outflow",
    management: "Management",
    progress: "Progress",
    confirmDeletePhoto: "Are you sure you want to remove this profile photo?",
    changePhoto: "Change Photo",
    deletePhoto: "Delete Photo",
    searchProducts: "Search products...",
    searchRequests: "Search requests...",
    noResults: "No results found",
    addStaff: "Add staff",
    reportIssue: "Report Issue",
    reportIssueDesc: "Having trouble? Send us a detailed report.",
    issueType: "Issue Type",
    bug: "Bug / Error",
    improvement: "Feature Request",
    other: "Other",
    message: "Message",
    sendReport: "Send Report",
    directSale: "Direct Sale",
    orderFulfilled: "Order Fulfilled",
    awaitingProduction: "Awaiting Production",
    productionInProgress: "Production In Progress",
    advancePayment: "Advance Payment",
    remainingBalance: "Remaining Balance",
    additionalNote: "Additional Note",
    etb: import.meta.env.VITE_CURRENCY,
    paid: "Paid",
    due: "Due",
    dayLockedFinal: "Day Locked — Final",
    netInStock: "Net in stock:",
    recordedBy: "Recorded by:",
    productionBatches: "Production Batches",
    confirmedBatchesSingle: "confirmed batch",
    confirmedBatchesPlural: "confirmed batches",
    manage: "Manage",
    noConfirmedProductionBatches: "No confirmed production batches for this period.",
    transactionSingle: "transaction",
    transactionPlural: "transactions",
    byProduct: "By Product",
    records: "Records",
    noSalesRecordsPeriod: "No sales records for this period.",
    deletionWarning: "Deletion is permanent and cannot be undone. Use only to correct entry errors.",
    deleteThisBatch: "Delete this batch",
    deleteThisSale: "Delete this sale",
  },
  am: {
    dashboard: "ዳሽቦርድ",
    products: "ምርቶች",
    financials: "ፋይናንስ",
    inventory: "መጋዘን",
    staff: "ሰራተኞች",
    production: "ምርት ዝግጅት",
    orders: "ትዕዛዞች",
    expenses: "ወጪዎች",
    sales: "ሽያጭ",
    stock: "ክምችት",
    store: "መጋዘን",
    logout: "ውጣ",
    settings: "ቅንብሮች",
    welcome: "እንኳን ደህና መጡ",
    pending: "በጥበቃ ላይ",
    confirmed: "የተረጋገጠ",
    approve: "አጽድቅ",
    confirm: "አረጋግጥ",
    cancel: "ሰርዝ",
    save: "አስቀምጥ",
    edit: "አስተካክል",
    delete: "ሰርዝ",
    add: "ጨምር",
    customer: "ደንበኛ",
    phone: "ስልክ",
    qty: "ብዛት",
    price: "ዋጋ",
    total: "ጠቅላላ",
    date: "ቀን",
    deliveryDate: "የማድረሻ ቀን",
    status: "ሁኔታ",
    category: "መድብ",
    dailyLog: "የዕለት ተዕለት ምዝግብ",
    search: "ፈልግ...",
    description: "መግለጫ",
    notes: "ማስታወሻ",
    addExpense: "ወጪ መዝግብ",
    optional: "አማራጭ",
    filter: "አጣራ",
    all: "ሁሉም",
    history: "ታሪክ",
    recentSubmissions: "የቅርብ ጊዜ ግቤቶች",
    logBatch: "ምርት መዝግብ",
    orderQueue: "የትዕዛዝ ወረፋ",
    pendingActions: "በጥበቃ ላይ ያሉ ስራዎች",
    waitingApproval: "የባለቤት ማረጋገጫ ይጠበቃል",
    received: "ተቀባይነት አግኝቷል",
    inProgress: "በሂደት ላይ",
    ready: "ዝግጁ",
    completed: "ተጠናቋል",
    startProduction: "ምርት ጀምር",
    markReady: "ዝግጁ መሆኑን አሳውቅ",
    completeOrder: "ትዕዛዙን አከናውን",
    confirmBatch: "ምርቱን አረጋግጥ",
    declineBatch: "ምርቱን ሰርዝ",
    decline: "ሰርዝ",
    bakeryGuard: import.meta.env.VITE_BUSINESS_NAME,
    menuPrice: "የሱቅ ዋጋ",
    setUnitPrice: "የአንዱን ዋጋ ወስን",
    inventoryStock: "የመጋዘን ሃብት",
    stockManagement: "የክምችት አስተዳደር",
    tag: "መለያ",
    uom: "መመዘኛ",
    addItem: "ዕቃ ጨምር",
    editItem: "ዕቃ አስተካክል",
    amountSpent: "የወጣው መጠን",
    enterPin: "ለመቀጠል ባለ 4-ዲጂት ፒንዎን ያስገቡ",
    loginHint: "ፒንዎን በኪቦርድ ለማስገባት ከላይ ይንኩ",
    allProductionConfirmed: "ሁሉም ምርቶች ተረጋግጠዋል!",
    noOrdersWaiting: "ማረጋገጫ የሚጠብቅ ትዕዛዝ የለም።",
    invalidPriceAlert: "እባክዎ ለዚህ ትዕዛዝ ትክክለኛ ዋጋ ያስገቡ።",
    availableStock: "ያለ ክምችት",
    currentInventory: "የአሁኑ ዝርዝር",
    noStock: "በክምችት ውስጥ ምንም ምርት የለም።",
    totalValue: "ጠቅላላ ዋጋ",
    perUnit: "በአንድ",
    removeProductConfirm: "ይህን ምርት ከዝርዝሩ ውስጥ ያስወግዱ?",
    menuEmpty: "የምርት ዝርዝርዎ ባዶ ነው።",
    defineOfferings: "ምርቶችን እና መደበኛ ዋጋዎችን ይግለጹ",
    editStaffName: "የሰራተኛ ስም አርም",
    item: "ዕቃ",
    unit: "መመዘኛ",
    confirmDeleteItem: "እርግጠኛ ነዎት ይህንን ዕቃ መሰረዝ ይፈልጋሉ?",
    changePin: "የመግቢያ ኮድ ቀይር",
    renameStaffPrompt: "ለሰራተኛው አዲስ ስም ያስገቡ፡",
    updatePinPrompt: "አዲስ ባለ 4-አሃዝ ፒን ያስገቡ፡",
    invalidPinAlert: "ፒን በትክክል 4 አሃዞች መሆን አለበት።",
    hotSells: "ተፈላጊ ምርቶች",
    deadStock: "ቀዝቃዛ ምርቶች",
    todayProduction: "የዛሬ ምርት",
    todayCollected: "የዛሬ ስብስብ",
    personalPerformance: "የግል አፈጻጸም",
    mySales: "የእኔ ሽያጭ",
    myProduction: "የእኔ ምርት",
    rejected: "ተቀባይነት የሌለው",
    lockDay: "ቀኑን ዝጋ",
    unlockDay: "ቀኑን ክፈት",
    dayLocked: "ይህ ቀን ተዘግቷል",
    leftovers: "የተረፉ ምርቶች",
    reportLeftovers: "የተረፉ ምርቶችን መዝግብ",
    noLeftoversReported: "ዛሬ ምንም የተረፈ ምርት አልተመዘገበም።",
    unsoldProducts: "ያልተሸጡ ምርቶች",
    leftoverValue: "ያልተሸጠ ክምችት ዋጋ",
    noLeftovers: "ለዚህ ጊዜ ምንም ያልተሸጡ ምርቶች አልተመዘገቡም።",
    error: "ስህተት",
    syncError: "የምርት ጥያቄው አልተሳካም። እባክዎ የበይነመረብ ግንኙነትዎን ያረጋግጡ።",
    submitBatch: "ምርት መዝግብ",
    businessClosed: "ንግድ ተዘግቷል",
    businessOpen: "ንግድ ክፍት ነው",
    auditReport: "የኦዲት ሪፖርት",
    totalSales: "ጠቅላላ ሽያጭ",
    netProfit: "የተጣራ ትርፍ",
    salesTrends: "የሽያጭ ሁኔታዎች",
    breakdown: "ዝርዝር",
    moreTransactions: "ተጨማሪ ግብይቶች",
    day: "ቀን",
    week: "ሳምንት",
    month: "ወር",
    year: "ዓመት",
    units: "ብዛት",
    theme: "ገጽታ",
    light: "ብርሃን",
    dark_theme: "ጨለማ",
    system: "ሲስተም",
    receipt: "ደረሰኝ",
    saleSuccessful: "ሽያጩ ተሳክቷል",
    print: "አትም",
    customerCopy: "የደንበኛ ኮፒ",
    thankYou: "ስለገዙልን እናመሰግናለን!",
    orderNumber: "ትዕዛዝ ቁጥር",
    cleaning: "ጽዳት እና አቅርቦቶች",
    transport: "ትራንስፖርት / አቅርቦት",
    utilities: "መገልገያዎች",
    maintenance: "ጥገና",
    misc: "የተለያዩ",
    preferencesAppInfo: "Preferences & App Info",
    appearance: "መልክ",
    themePreference: "Theme Preference",
    themeSystemHint: "የእርስዎ መሣሪያ ከሚጠቀምበት ገጽታ ጋር በራስ-ሰር ይጣጣማል።",
    themeManualHint: "ሲስተሙ ምንም ይሁን ምን አፕሊኬሽኑ በ {theme} ገጽታ ላይ ይቆያል።",
    account: "መለያ",
    userId: "መለያ ቁጥር",
    about: "ስለ አፕሊኬሽኑ",
    appDescription: "ለዳቦ ቤቶች የተዘጋጀ የሽያጭ እና የክምችት አስተዳደር ሲስተም።",
    version: "ስሪት",
    buildDateText: "የተሰራበት ቀን",
    operational: "በስራ ላይ",
    copyright: "© 2026 SiawaHub • መብቱ በህግ የተጠበቀ ነው",
    productMenu: "የምርት ዝርዝር",
    masterDashboard: "ዋና ዳሽቦርድ",
    addProduct: "ምርት ጨምር",
    menu: "ሜኑ",
    pinsAccessControl: "የደህንነት ቁጥጥር",
    administrativeControl: "የባለቤት ቁጥጥር",
    adminControlDesc: "እንደ ባለቤት የሰራተኞችን ስም የመቀየር እና ፒን ኮዳቸውን ወዲያውኑ የመቀየር ሙሉ ስልጣን አለዎት።",
    portal: "ፖርታል",
    liveInsights: "ቀጥታ መረጃ",
    liveSync: "ቀጥታ መመሳሰል",
    dailyRevenue: "የዕለት ገቢ",
    activeStaff: "ንቁ ሰራተኞች",
    stockAlerts: "የክምችት ማሳወቂያ",
    businessClosedDesc: "ቀኑ ገና አልተከፈተም ወይም ተዘግቷል። ሽያጭ ማከናወን አይቻልም።",
    businessOpenDesc: "የተከፈተው በ",
    startOfDay: "የእለቱ ጅምር",
    openShop: "ሱቅ ክፈት",
    closeShop: "ሱቅ ዝጋ",
    performance: "አፈጻጸም",
    batchApprovalsQueue: "የምርት ማረጋገጫ ተራ",
    viewAll: "ሁሉንም እይ",
    noPendingBatches: "ማረጋገጫ የሚጠብቅ ምንም ምርት የለም።",
    pendingLabel: "በጥበቃ ላይ",
    businessPerformance: "የቢዝነስ አፈጻጸም አጠቃላይ እይታ",
    ledger: "ሌጀር",
    noSales: "ምንም ሽያጭ አልተመዘገበም",
    noExpenses: "ምንም ወጪ አልተመዘገበም",
    noDescription: "ምንም መግለጫ የለም",
    rev: "ገቢ፡",
    exp: "ወጪ፡",
    by: "በ",
    craftingExcellence: "ጥራትን ማረጋገጥ",
    enterQuantity: "ብዛትን ያስገቡ",
    readyFirstBatch: "ለመጀመሪያው ምርት ዝግጁ",
    efficiencyRedefined: "ቅልጥፍና በአዲስ መልክ",
    efficiencyDesc: "ከላይ ማንኛውንም ምርት ይጫኑ፣ ብዛቱን ያስገቡ እና ወዲያውኑ ወደ ክምችት ይጨምሩ።",
    addNewProductTitle: "አዲስ ምርት ጨምር",
    requestNewProductTitle: "ምርት እንዲጨመር ጠይቅ",
    egWhiteBread: "ምሳሌ፡ ነጭ ዳቦ",
    addedDirectly: "ይህ ምርት በቀጥታ ወደ ዝርዝሩ ይታከላል።",
    requestedForApproval: "ይህ ምርት በባለቤቱ እንዲረጋገጥ ይጠየቃል።",
    submitRequest: "ጥያቄውን ላክ",
    ingredient: "ግብዓት",
    packaging: "ማሸጊያ",
    equipment: "መሣሪያ",
    egFlour: "ምሳሌ፡ ዱቄት",
    efficiencyNote: "የቅልጥፍና ማስታወሻ",
    efficiencyNoteDesc: "የእርስዎ አፈጻጸም የሚሰላው በሲስተሙ ውስጥ በተመዘገቡ የቀጥታ የሽያጭ መረጃዎች ላይ በመመስረት ነው።",
    insufficientStock: "በቂ ክምችት የለም!",
    pointOfSale: "መሸጫ ቦታ",
    selectItemRecordSale: "ምርት ይምረጡ እና ሽያጭ ይመዝግቡ",
    noAvailableStock: "ለመሸጥ የሚገኝ ክምችት የለም።",
    left: "ቀሪ",
    available: "አለ",
    saleQuantity: "የሽያጭ ብዛት",
    totalAmount: "ጠቅላላ ዋጋ",
    tooMuch: "በጣም ብዙ!",
    sell: "ሽጥ",
    historyLog: "የታሪክ መዝገብ",
    noSalesRecordedToday: "ዛሬ የተመዘገበ ሽያጭ የለም።",
    soldBy: "የሸጠው፡",
    whatFor: "ይህ ወጪ ለምን ነበር?",
    saving: "በመቀመጥ ላይ...",
    last30Days: "የመጨረሻዎቹ 30 ቀናት",
    networkErrorOrders: "የኔትወርክ ስህተት፡ ትዕዛዝ ለመጨመር እባክዎ ኢንተርኔት ያገናኙ።",
    networkErrorStatus: "የኔትወርክ ስህተት፡ ሁኔታውን ለማስተካከል እባክዎ ኢንተርኔት ያገናኙ።",
    newOrder: "አዲስ ትዕዛዝ",
    createNewOrder: "አዲስ ትዕዛዝ ፍጠር",
    product: "ምርት",
    selectProduct: "ምርት ይምረጡ...",
    confirmOrder: "ትዕዛዝ አረጋግጥ",
    deliveryLabel: "የማድረሻ ጭነት፡",
    awaiting: "በጥበቃ ላይ",
    noActiveOrders: "ምንም አይነት ትዕዛዝ የለም",
    today: "ዛሬ",
    tomorrow: "ነገ",
    old: "ቀድሞ",
    new: "አዲስ",
    ordersReadyAlert: "ትዕዛዞች ለርክክብ ዝግጁ ናቸው!",
    pickupPrompt: "ትዕዛዞችን ለማየት እና ለመጨረስ እዚህ ይጫኑ",
    notifications: "ማሳወቂያዎች",
    noNotifications: "ምንም ንቁ ማሳወቂያዎች የሉም",
    markAsRead: "እንደተነበበ ምልክት አድርግ",
    markAllAsRead: "ሁሉንም እንደተነበቡ ምልክት አድርግ",
    browserNotifications: "የብሮውዘር ማሳወቂያዎች",
    enableNotifications: "ማሳወቂያዎችን ፍቀድ",
    categoryBread: "ዳቦ",
    categoryPastry: "ኬክ እና ፓስትሪ",
    categoryDrink: "መጠጥ",
    categoryMeals: "ምግብ",
    categorySnacks: "መክሰስ",
    categoryCookiesBiscuits: "ኩኪስ እና ብስኩት",
    categoryOther: "ሌላ",
    allCategories: "ሁሉም",
    notificationsEnabledHint: "በዚህ መሣሪያ ላይ ማሳወቂያዎች ተፈቅደዋል።",
    notificationsDisabledHint: "ማሳወቂያዎች በዚህ ብሮውዘር ላይ ተከልክለዋል ወይም አይሰሩም።",
    close: "ዝጋ",
    requestSubmitted: "ጥያቄው ለባለቤቱ እንዲፀድቅ ተልኳል",
    minStock: "ዝቅተኛ ክምችት",
    changeRequestApprovals: "የለውጥ ጥያቄዎች ማጽደቂያ",
    priceChange: "የዋጋ ለውጥ",
    oldPrice: "የቀድሞ ዋጋ",
    newPrice: "አዲስ ዋጋ",
    noPendingRequests: "ምንም ያልጸደቁ የለውጥ ጥያቄዎች የሉም",
    enterSecurePin: "ለመቀጠል ሚስጥራዊ ፒንዎን ያስገቡ",
    invalidPin: "የተሳሳተ ፒን",
    securityShield: "የደህንነት መከላከያ ንቁ ነው",
    forgotPin: "ፒንዎን ረስተዋል?",
    bakeryManagementSystem: import.meta.env.VITE_BUSINESS_NAME,
    syncing: "መረጃ በመመሳሰል ላይ...",
    optimizingMobile: "ለሞባይል አጠቃቀም በማመቻቸት ላይ",
    saveSuccessful: "በተሳካ ሁኔታ ተቀምጧል",
    hide: "ደብቅ",
    showFullBreakdown: "ሙሉ ዝርዝር አሳይ",
    clickToExpand: "ለማስፋት ይጫኑ",
    waste: "ብክነት",
    recordWaste: "ብክነት መዝግብ",
    productionTargets: "የምርት ግቦች",
    setTarget: "ግብ አስቀምጥ",
    actual: "ትክክለኛው",
    target: "ግብ",
    variance: "ልዩነት",
    reason: "ምክንያት",
    remaining: "የቀረ",
    ownerDashboard: "የባለቤት ዳሽቦርድ",
    shopOpen: "ሱቅ ክፍት ነው",
    shopClosed: "ሱቅ ተዘግቷል",
    at: "በ",
    items: "ምርቶች",
    reviewBatches: "የምርት ዙሮችን አጽድቅ ወይም ውድቅ አድርግ",
    pendingApprovals: "እንዲረጋገጡ የሚጠብቁ",
    noPendingApprovals: "ምንም የሚረጋገጥ የለም።",
    lowStockAlerts: "ዝቅተኛ ክምችት ማሳወቂያ",
    changeRequests: "የለውጥ ጥያቄዎች",
    noWasteRecorded: "ለዚህ ጊዜ ምንም የተመዘገበ ብክነት የለም።",
    wasteCategory: "የብክነት አይነት",
    spoilage: "መበላሸት",
    damaged: "የተበላሸ",
    leftover: "የተረፈ",
    dailyHub: "ውይይት",
    typeMessage: "መልዕክት ይጻፉ...",
    send: "ላክ",
    hubEmpty: "እንኳን ወደ ዴይሊ ሀብ በደህና መጡ! ውይይቱን ይጀምሩ።",
    orderReady: "ትዕዛዝ ዝግጁ ነው",
    lowStockAlert: "ዝቅተኛ ክምችት ማሳወቂያ",
    pettyCash: "ፔቲ ካሽ (የችርቻሮ ገንዘብ)",
    addCash: "ገንዘብ ጨምር",
    spendCash: "ገንዘብ አውጣ",
    currentBalance: "ያለ ቀሪ ሂሳብ",
    inflow: "ገቢ",
    outflow: "ወጪ",
    management: "አስተዳደር",
    progress: "የስራ ሂደት",
    confirmDeletePhoto: "እርግጠኛ ነዎት ይህን የፕሮፋይል ፎቶ ማስወገድ ይፈልጋሉ?",
    changePhoto: "ፎቶ ቀይር",
    deletePhoto: "ፎቶ ሰርዝ",
    searchProducts: "ምርቶችን ይፈልጉ...",
    searchRequests: "ጥያቄዎችን ይፈልጉ...",
    noResults: "ምንም ውጤት አልተገኘም",
    addStaff: "ሰራተኛ ያክሉ",
    reportIssue: "ችግር ሪፖርት ያድርጉ",
    reportIssueDesc: "ችግር አጋጥሞታል? ዝርዝር ሪፖርት ይላኩልን።",
    issueType: "የችግር አይነት",
    bug: "ስህተት / ችግር",
    improvement: "የባህሪ ጥያቄ",
    other: "ሌላ",
    message: "መልዕክት",
    sendReport: "ሪፖርት ላክ",
    directSale: "ቀጥታ ሽያጭ",
    orderFulfilled: "ትዕዛዝ ተጠናቋል",
    awaitingProduction: "ምርት በመጠባበቅ ላይ",
    productionInProgress: "ምርት በሂደት ላይ",
    advancePayment: "የቅድሚያ ክፍያ",
    remainingBalance: "የሚቀረው ቀሪ",
    additionalNote: "ተጨማሪ ማስታወሻ",
    etb: import.meta.env.VITE_CURRENCY,
    paid: "የተከፈለ",
    due: "ቀሪ",
    dayLockedFinal: "ቀኑ ተዘግቷል — የመጨረሻ",
    netInStock: "በክምችት ያለው:",
    recordedBy: "የመዘገበው:",
    productionBatches: "የተመረቱ ምርቶች",
    confirmedBatchesSingle: "የተረጋገጠ ምርት",
    confirmedBatchesPlural: "የተረጋገጡ ምርቶች",
    manage: "አስተዳድር",
    noConfirmedProductionBatches: "በዚህ ጊዜ ምንም የተረጋገጡ ምርቶች የሉም።",
    transactionSingle: "ግብይት",
    transactionPlural: "ግብይቶች",
    byProduct: "በምርት አይነት",
    records: "መዝገቦች",
    noSalesRecordsPeriod: "በዚህ ጊዜ ምንም የሽያጭ መዝገብ የለም።",
    deletionWarning: "መሰረዝ ዘላቂ ነው እና ሊቀለበስ አይችልም። ለስህተት እርማት ብቻ ይጠቀሙ።",
    deleteThisBatch: "ይህንን ምርት ሰርዝ",
    deleteThisSale: "ይህንን ሽያጭ ሰርዝ",
  },
  om: {
    dashboard: "Daashibordii",
    products: "Oomishoota",
    financials: "Faayinaansii",
    inventory: "Kuusaa",
    staff: "Hojjettoota",
    production: "Oomisha",
    orders: "Ajajoota",
    expenses: "Baasiiwwan",
    sales: "Gurgurtaa",
    stock: "Kuusaa",
    store: "Kuusaa",
    logout: "Ba'i",
    settings: "Qindaa'ina",
    welcome: "Baga nagaan dhuftan",
    pending: "EEGUMSA IRRA",
    confirmed: "MIRKAA'EEERA",
    approve: "Mirkaneessi",
    confirm: "Mirkaneessi",
    cancel: "Haqi",
    save: "Ol kaayi",
    edit: "Gulaali",
    delete: "Haqi",
    add: "Dabali",
    customer: "Maamiltoota",
    phone: "Bilbila",
    qty: "Baay'ina",
    price: "Gatii",
    total: "Waliigala",
    date: "Guyyaa",
    deliveryDate: "Guyyaa Geessitii",
    status: "Haala",
    category: "Ramaddii",
    dailyLog: "Galmee Guyyaa",
    search: "Barbaadi...",
    description: "Ibsa",
    notes: "Yaada",
    addExpense: "Baasii Dabali",
    optional: "filannoo",
    filter: "Gola",
    all: "Hunda",
    history: "Seenaa",
    recentSubmissions: "Galmeewwan Dhiyoo",
    logBatch: "Oomisha Galmeessi",
    orderQueue: "Tarree Ajajootaa",
    pendingActions: "Gochaawwan Eeggaman",
    waitingApproval: "Mirkaneessa Abbaa Qabeenyaa Eeggachaa jira",
    received: "Fudhatameera",
    inProgress: "Hojii irra jira",
    ready: "Qophaa'eera",
    completed: "Xumurameera",
    startProduction: "Oomisha Jalqabi",
    markReady: "Qophaahuu isaa mirkaneessi",
    completeOrder: "Ajaja Xumuri",
    confirmBatch: "Oomisha Mirkaneessi",
    declineBatch: "Oomisha Haq",
    decline: "Haqi",
    bakeryGuard: import.meta.env.VITE_BUSINESS_NAME,
    menuPrice: "Gatii Meenuu",
    setUnitPrice: "Gatii Tokkoo Kaayi",
    inventoryStock: "Qabeenya Kuusaa",
    stockManagement: "Bulchiinsa Kuusaa",
    tag: "Meqaa",
    uom: "Saffisa",
    addItem: "Meesshaa Dabali",
    editItem: "Meesshaa Gulaali",
    amountSpent: "Baasii Bahe",
    enterPin: "Itti fufuuf koodii kee galchi",
    loginHint: "Koodii gabattee keetiin galchuuf as tuqi",
    allProductionConfirmed: "Oomishni hundi mirkanaa'eera!",
    noOrdersWaiting: "Ajajni mirkaneessa eeggatu hin jiru.",
    invalidPriceAlert: "Ajaja kanaaf gatii sirrii galchi.",
    availableStock: "Kuusaa Jiru",
    currentInventory: "Kuusaa Ammaa",
    noStock: "Oomishi kuusaa keessa hin jiru.",
    totalValue: "Gatii Waliigalaa",
    perUnit: "tokkoon",
    removeProductConfirm: "Oomisha kana meenuu keessaa haquu barbaaddu?",
    menuEmpty: "Meenuun kee duwwaa dha.",
    defineOfferings: "Gatiiwwan oomishaa fi tajaajila adda baasi",
    editStaffName: "Maqaa Hojjetaa Gulaali",
    item: "Meesshaa",
    unit: "Safartuu",
    confirmDeleteItem: "Meesshaa kana haquun kee mirkanaa'aadhaa?",
    changePin: "Koodii Seensaa Jijjiiri",
    renameStaffPrompt: "Maqaa haaraa hojjetaa galchi:",
    updatePinPrompt: "Koodii haaraa galchi:",
    invalidPinAlert: "Koodiin lakkoofsa 4 qofa ta'uu qaba.",
    hotSells: "Oomisha Gurgurtaa Olaanaa",
    deadStock: "Oomisha Hin Gurguramne",
    todayProduction: "Oomisha Har'aa",
    todayCollected: "Gurgurtaa Har'aa",
    personalPerformance: "Raawwii koo",
    mySales: "Gurgurtaa koo",
    myProduction: "Oomisha koo",
    rejected: "Kufaa",
    lockDay: "Guyyaa Cufi",
    unlockDay: "Guyyaa Bani",
    dayLocked: "Guyyaan kun cufameera",
    leftovers: "Hambaalee",
    reportLeftovers: "Hambaalee Galmeessi",
    noLeftoversReported: "Hambaan har'a galmeeffame hin jiru.",
    unsoldProducts: "Oomishoota Hin Gurguramne",
    leftoverValue: "Gatii Oomisha Hin Gurguramne",
    noLeftovers: "Oomishi hin gurguramne galmeeffame hin jiru.",
    error: "Dogoggora",
    syncError: "Gaaffiin oomishaa hin milkoofne. Interneetii kee mirkaneessi.",
    submitBatch: "Oomisha Galmeessi",
    businessOpen: "Banameera",
    businessClosed: "Cufameera",
    auditReport: "Gabaasa Oodiitii",
    totalSales: "Gurgurtaa Waliigalaa",
    netProfit: "Bu'aa Qulqulluu",
    salesTrends: "Haala Gurgurtaa",
    breakdown: "Ibsa Guutuu",
    moreTransactions: "transactions dabali",
    day: "Guyyaa",
    week: "Torban",
    month: "Ji'a",
    year: "Waggaa",
    units: "Baay'ina",
    theme: "Moodii",
    light: "Ibsaa",
    dark_theme: "Dukkana",
    system: "Sirna",
    receipt: "Nagahee",
    saleSuccessful: "Gurgurtaan milkaa'eera",
    print: "Maxxansi",
    customerCopy: "Kooppii Maamilaa",
    thankYou: "Nu filachuu keessaniif galatoomaa!",
    orderNumber: "Lakkoofsa Ajajaa #",
    cleaning: "Qulqulleessuu",
    transport: "Geejjiba",
    utilities: "Tajaajila Bu'uraa",
    maintenance: "Suphaa",
    misc: "Kanneen biroo",
    preferencesAppInfo: "Preferences & App Info",
    appearance: "Bifa",
    themePreference: "Filannoo Moodii",
    themeSystemHint: "Appiin kun bifa meesha keetii waliin ofumaan wal simata.",
    themeManualHint: "Appiin kun moodii {theme} irra tura.",
    account: "Akkaawuntii",
    userId: "ID Fayyadamaa",
    about: "Waa’ee Appii",
    appDescription: "Bulchiinsa kuusaa fi gurgurtaa beekariif qophaa’e.",
    version: "Viraajinii",
    buildDateText: "Guyyaa itti hojjetame",
    operational: "Hojii irra jira",
    copyright: "© 2026 SiawaHub • Mirgi hunduu eegamaadha",
    productMenu: "Meenuu Oomishaa",
    masterDashboard: "Master Dashboard",
    addProduct: "Oomisha Dabali",
    menu: "Meenuu",
    pinsAccessControl: "To’annoo Seensaa",
    administrativeControl: "To’annoo Abbaa Qabeenyaa",
    adminControlDesc: "Akka abbaa qabeenyaatti maqaa hojjettootaa jijjiiruu fi koodii isaanii yeruma sana jijjiiruuf mirga guutuu qabdu.",
    portal: "Poortaalii",
    liveInsights: "Ragaalee Kallattii",
    liveSync: "Live Sync",
    dailyRevenue: "Gali Guyyaa",
    activeStaff: "Hojjettoota Hojii irra jiran",
    stockAlerts: "Beeksisa Kuusaa",
    businessClosedDesc: "Guyyaan kun hin banamne ykn cufameera. Gurgurtaan hin danda'amu.",
    businessOpenDesc: "Opened at",
    startOfDay: "Start of Day",
    openShop: "Open Shop",
    closeShop: "Cufi",
    performance: "Raawwii",
    batchApprovalsQueue: "Tarree Mirkaneessa Oomishaa",
    viewAll: "Hundumaa ilaali",
    noPendingBatches: "Mirkaneessa eeggatu hin jiru.",
    pendingLabel: "EEGGACHAA",
    businessPerformance: "Ibsa Raawwii Bizinesii",
    ledger: "Lejeerii",
    noSales: "Gurgurtaan hin galmeeffamne",
    noExpenses: "Baasiin hin galmeeffamne",
    noDescription: "Ibsi hin jiru",
    rev: "Gali:",
    exp: "Baasii:",
    by: "tiin",
    craftingExcellence: "Oomisha Mirkaneessu",
    enterQuantity: "Baay’ina galchi",
    readyFirstBatch: "Oomisha jalqabaaf qophii",
    efficiencyRedefined: "Si’aayina fooyya’e",
    efficiencyDesc: "Oomisha kamiyyuu tuqi, baay’ina isaa galchi, yeruma sana kuusatti dabali.",
    addNewProductTitle: "Oomisha Haaraa Dabali",
    requestNewProductTitle: "Oomishni akka dabalamu gaafadhu",
    egWhiteBread: "fkn. Daabboo Adii",
    addedDirectly: "Oomishni kun kallattiን menuitti dabalamama.",
    requestedForApproval: "akka mirkanaa’u gaafatame!",
    submitRequest: "Gaaffii ergi",
    ingredient: "Galtee",
    packaging: "Paakeejingii",
    equipment: "Meeshaalee",
    egFlour: "fkn. Daakuu",
    efficiencyNote: "Yaadannoo Si’aayinaa",
    efficiencyNoteDesc: "Raawwiin kee ragaalee gurgurtaa kallattiን galmeeffaman irratti hundaa’ee shallagama.",
    insufficientStock: "Kuusaa gahaa miti!",
    pointOfSale: "Gurgurtaa",
    selectItemRecordSale: "Oomisha filadhu gurgurtaa galmeessi",
    noAvailableStock: "Gurgurtaaf oomishni jiru hin jiru.",
    left: "hafe",
    available: "jira",
    saleQuantity: "Baay’ina Gurgurtaa",
    totalAmount: "Gatii Waliigalaa",
    tooMuch: "Baay’ee dha!",
    sell: "Gurguri",
    historyLog: "Galmee Seenaa",
    noSalesRecordedToday: "Gurgurtaan har’a galmeeffame hin jiru.",
    soldBy: "Kan Gurgure:",
    whatFor: "Baasiin kun maaliif ture?",
    saving: "Ol kaayamaa jira...",
    last30Days: "Guyyoota 30n dhiyoo",
    networkErrorOrders: "Dogoggora neetworkii: Ajaja dabaluuf interneetii qunnamaa.",
    networkErrorStatus: "Dogoggora neetworkii: Haala ajajaa sirreessuuf interneetii qunnamaa.",
    newOrder: "Ajaja Haaraa",
    createNewOrder: "Ajaja Haaraa Uumi",
    product: "Oomisha",
    selectProduct: "Oomisha filadhu...",
    confirmOrder: "Ajaja mirkaneessi",
    deliveryLabel: "Guyyaa Geessitii:",
    awaiting: "Eeggachaa",
    noActiveOrders: "Ajajni jiru hin jiru",
    today: "Har’a",
    tomorrow: "Bor",
    old: "Dur",
    new: "Haaraa",
    ordersReadyAlert: "ajajni fudhaaf qophii dha!",
    pickupPrompt: "Ajajoota arguufi xumuruuf as tuqi",
    notifications: "Beeksisa",
    noNotifications: "Beeksisa jiru hin jiru",
    markAsRead: "Akka dubbisameetti mallatteessi",
    markAllAsRead: "Hunda akka dubbisameetti mallatteessi",
    browserNotifications: "Beeksisa Browser",
    enableNotifications: "Beeksisa hayyami",
    categoryBread: "Daabboo",
    categoryPastry: "Keekii",
    categoryDrink: "Dhugaatii",
    categoryMeals: "Nyaata",
    categorySnacks: "Snacks",
    categoryCookiesBiscuits: "Kuukiisii fi Biskutii",
    categoryOther: "Kan biroo",
    allCategories: "Hundaa",
    notificationsEnabledHint: "Beeksisi moobaayila kee irratti banameera.",
    notificationsDisabledHint: "Beeksisi browser kana irratti cufameera ykn hin hojjetu.",
    close: "Cufi",
    requestSubmitted: "Gaaffiin akka mirkanaa'uuf abbaa qabeenyaaf ergameera",
    minStock: "Kuusaa Xiqqaa",
    changeRequestApprovals: "Mirkaneessa Gaaffii Jijjiiramaa",
    priceChange: "Jijjiirama Gatii",
    oldPrice: "Gatii Duraa",
    newPrice: "Gatii Haaraa",
    noPendingRequests: "Gaaffiin jijjiiramaa eeggachaa jiru hin jiru",
    enterSecurePin: "Itti fufuuf koodii kee galchi",
    invalidPin: "Koodii dogoggoraa",
    securityShield: "Eegumsi nageenyaa hojiirra jira",
    forgotPin: "Koodii irraanfattee?",
    bakeryManagementSystem: import.meta.env.VITE_BUSINESS_NAME,
    syncing: "Walsimsiisaa jira...",
    optimizingMobile: "Muuxannoo mobaayila keessaf mijeessaa jira",
    saveSuccessful: "Milkaa’inaan kuusameera",
    hide: "Dhoksi",
    showFullBreakdown: "Guutuu Agarsiisi",
    clickToExpand: "Bal'isuuf cuqaasi",
    waste: "Qisaasama",
    recordWaste: "Qisaasama Galmeessi",
    productionTargets: "Galma",
    setTarget: "Targetii Kaayi",
    actual: "Actual",
    target: "Target",
    variance: "Variance",
    reason: "Sababa",
    remaining: "Kan Hafe",
    ownerDashboard: "Owner Dashboard",
    shopOpen: "Shop open",
    shopClosed: "Shop closed",
    at: "tti",
    items: "Meeshaalee",
    reviewBatches: "Oomisha mirkaneessi ykn didi",
    pendingApprovals: "Mirkaneessa Eeggachaa",
    noPendingApprovals: "Mirkaneessa Eeggachaa Hin Jiru",
    lowStockAlerts: "Kuusaa Xiqqaa",
    changeRequests: "Gaaffii Jijjiiramaa",
    noWasteRecorded: "Qisaasamni Galmeeffame Hin Jiru",
    wasteCategory: "Gosa Qisaasamaa",
    spoilage: "Tortora",
    damaged: "Manca'e",
    leftover: "Hambaa",
    dailyHub: "Haasawa",
    typeMessage: "Ergaa barreessi...",
    send: "Ergi",
    hubEmpty: "Baga Gara DailyHub nagaan dhuftan! Marii jalqabaa.",
    orderReady: "Ajajni Qophaayeera",
    lowStockAlert: "Kuusaan dhumachaa jira",
    pettyCash: "Maallaqa Xiqqaa (Petty Cash)",
    addCash: "Maallaqa Dabali",
    spendCash: "Maallaqa Baasi",
    currentBalance: "Haftee Ammaa",
    inflow: "Galii",
    outflow: "Baasii",
    management: "Bulchiinsa",
    progress: "Adeemsa Hojii",
    confirmDeletePhoto: "Suuraa profilii kana haquu kee mirkaneeffatteettaa?",
    changePhoto: "Suuraa Jijjiiri",
    deletePhoto: "Suuraa Haqi",
    searchProducts: "Oomishaalee barbaaduu...",
    searchRequests: "Gaaffiiwwan barbaaduu...",
    noResults: "Bu'aan hin argamne",
    addStaff: "Hojjetaa dabali",
    reportIssue: "Rakkkoo Gabaasi",
    reportIssueDesc: "Rakkkoon isin mudateeraa? Gabaasa bal'aa nuuf ergite.",
    issueType: "Gosa Rakkkoo",
    bug: "Dogoggora",
    improvement: "Gaaffii Dabalataa",
    other: "Kan biroo",
    message: "Ergaa",
    sendReport: "Gabaasa Ergi",
    directSale: "Gurgurtaa Kallattii",
    orderFulfilled: "Ajajni Xumurameera",
    awaitingProduction: "Oomisha Eeggachaa",
    productionInProgress: "Oomishni Adeemsarra Jira",
    advancePayment: "Kaffaltii Duraa",
    remainingBalance: "Haftee Hafu",
    additionalNote: "Yaada Dabalataa",
    etb: import.meta.env.VITE_CURRENCY,
    paid: "Kaffalame",
    due: "Haftee",
    dayLockedFinal: "Guyyaan Cufameera — Dhumaa",
    netInStock: "Kuusaa keessa kan jiru:",
    recordedBy: "Kan galmeesse:",
    productionBatches: "Omishaale Baay'ina",
    confirmedBatchesSingle: "omisha mirkanaa'e",
    confirmedBatchesPlural: "omishaale mirkanaa'an",
    manage: "Bulchi",
    noConfirmedProductionBatches: "Yeroo kanaaf omishni mirkanaa'e hin jiru.",
    transactionSingle: "bittaa",
    transactionPlural: "bittaawwan",
    byProduct: "Gosa Omishaatiin",
    records: "Galmeewwan",
    noSalesRecordsPeriod: "Yeroo kanaaf galmeen gurgurtaa hin jiru.",
    deletionWarning: "Haqamuun dhaabbataadha, deebifamuu hin danda'u. Dogoggora gaafachuu qofaaf fayyadamaa.",
    deleteThisBatch: "Omisha kana haqi",
    deleteThisSale: "Gurgurtaa kana haqi",
  },
};
