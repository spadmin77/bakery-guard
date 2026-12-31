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
  search: string;
  description: string;
  notes: string;
  optional: string;
  filter: string;
  all: string;
  history: string;
  recentSubmissions: string;
  waitingApproval: string;
  received: string;
  inProgress: string;
  ready: string;
  completed: string;
  startProduction: string;
  markReady: string;
  completeOrder: string;
  decline: string;
  bakeryGuard: string;
  menuPrice: string;
  tag: string;
  uom: string;
  addItem: string;
  editItem: string;
  availableStock: string;
  noStock: string;
  totalValue: string;
  removeProductConfirm: string;
  menuEmpty: string;
  item: string;
  unit: string;
  confirmDeleteItem: string;
  todayProduction: string;
  todayCollected: string;
  personalPerformance: string;
  mySales: string;
  myProduction: string;
  rejected: string;
  lockDay: string;
  unlockDay: string;
  confirmLockDay: string;
  dayLocked: string;
  needsOtherReviewer: string;
  priceLocked: string;
  leftovers: string;
  error: string;
  syncError: string;
  auditReport: string;
  totalSales: string;
  netProfit: string;
  breakdown: string;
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
  print: string;
  thankYou: string;
  orderNumber: string;
  cleaning: string;
  transport: string;
  utilities: string;
  maintenance: string;
  misc: string;
  appearance: string;
  account: string;
  about: string;
  version: string;
  operational: string;
  copyright: string;
  productMenu: string;
  addProduct: string;
  menu: string;
  portal: string;
  stockAlerts: string;
  performance: string;
  ledger: string;
  noSales: string;
  noExpenses: string;
  noDescription: string;
  rev: string;
  exp: string;
  by: string;
  readyFirstBatch: string;
  batchReviewTitle: string;
  batchReviewHelp: string;
  ingredient: string;
  packaging: string;
  equipment: string;
  egFlour: string;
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
  enableNotifications: string;
  categoryBread: string;
  categoryPastry: string;
  categoryDrink: string;
  categoryMeals: string;
  categorySnacks: string;
  categoryCookiesBiscuits: string;
  categoryOther: string;
  allCategories: string;
  close: string;
  minStock: string;
  newPrice: string;
  noPendingRequests: string;
  syncing: string;
  saveSuccessful: string;
  hide: string;
  showFullBreakdown: string;
  clickToExpand: string;
  waste: string;
  addWaste: string;
  selectCategory: string;
  recordWaste: string;
  productionTargets: string;
  setTarget: string;
  actual: string;
  target: string;
  variance: string;
  reason: string;
  remaining: string;
  shopOpen: string;
  shopClosed: string;
  at: string;
  items: string;
  permissions: string;
  pageAccess: string;
  pendingApprovals: string;
  noPendingApprovals: string;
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
  yes: string;
  no: string;
  action: string;
  page: string;
  features: string;
  byRole: string;
  byPerson: string;
  needs: string;
  pageOff: string;
  person: string;
  roleSetting: string;
  changed: string;
  useRoleSettings: string;
  permissionHint: string;
  permissionNote: string;
  personHint: string;
  noStaffYet: string;
  permissionsUpgrade: string;
  priceNotAllowed: string;
  submitBatch: string;
  materialsUsed: string;
  inStock: string;
  approvedToday: string;
  targetsMet: string;
  cannotSubmit: string;
  summary: string;
  unitsSold: string;
  wasteValue: string;
  type: string;
  soldBy: string;
  created: string;
  exportReport: string;
  exportSheet: string;
  exportPdf: string;
  fromDate: string;
  toDate: string;
  loadingReport: string;
  noReportRecords: string;
  exportUnsynced: string;
  accountHint: string;
  displaySection: string;
  displayHint: string;
  languageLabel: string;
  notificationsHint: string;
  notificationsSwitch: string;
  notificationsOn: string;
  notificationsOff: string;
  popups: string;
  popupsBlocked: string;
  businessSection: string;
  businessHint: string;
  businessName: string;
  saveName: string;
  nameUpdated: string;
  businessLogo: string;
  uploadLogo: string;
  resetLogo: string;
  logoUpdated: string;
  logoRestored: string;
  timeAndCurrency: string;
  teamSection: string;
  teamHint: string;
  helpSection: string;
  sending: string;
  calculator: string;
  clearAll: string;
  deleteDigit: string;
  divide: string;
  multiply: string;
  subtract: string;
  addition: string;
  equals: string;
  copyAnswer: string;
  noAnswer: string;
  cart: string;
  cartEmpty: string;
  removeFromCart: string;
  enterQuantity: string;
  cartUpgrade: string;
  updateReady: string;
  updateNow: string;
  onlyLeft: string;
  navDaily: string;
  navStock: string;
  noEntries: string;
  showPassword: string;
}

export const translations: Record<Language, TranslationContent> = {
  en: {
    dashboard: "Dashboard",
    yes: "Yes",
    no: "No",
    action: "Action",
    page: "Page",
    features: "Features",
    byRole: "By role",
    byPerson: "By person",
    needs: "Needs",
    pageOff: "Page off",
    person: "Person",
    roleSetting: "Role setting",
    changed: "Changed",
    useRoleSettings: "Use role settings",
    permissionHint: "Select Yes or No to change it. Changes save immediately.",
    permissionNote: "The owner always has full access. Home and Settings are open to everyone. Only the owner can open Permissions.",
    personHint: "A change here applies to this person only and stays when the role setting changes.",
    noStaffYet: "Add staff to set permissions for one person.",
    permissionsUpgrade: "Run database.sql in the Supabase SQL Editor to manage permissions here.",
    priceNotAllowed: "You cannot change prices",
    submitBatch: "Submit batch",
    materialsUsed: "Materials used",
    inStock: "in stock",
    approvedToday: "Approved today",
    targetsMet: "Targets met",
    cannotSubmit: "You can view this page but not submit batches.",
    summary: "Summary",
    unitsSold: "Units sold",
    wasteValue: "Waste value",
    type: "Type",
    soldBy: "Sold by",
    created: "Created",
    exportReport: "Export report",
    exportSheet: "Excel (CSV)",
    exportPdf: "Print or save as PDF",
    fromDate: "From",
    toDate: "To",
    loadingReport: "Loading records…",
    noReportRecords: "No records for these dates",
    exportUnsynced: "This includes saved or unsent entries. Reconnect for final figures.",
    accountHint: "Your photo, name and role",
    displaySection: "Display and language",
    displayHint: "How the app looks on this device",
    languageLabel: "Language",
    notificationsHint: "Alerts for orders, batches, stock, waste and chat",
    notificationsSwitch: "Notifications on this device",
    notificationsOn: "On. New alerts appear under the bell.",
    notificationsOff: "Off. This device shows no alerts.",
    popups: "Pop-ups while the app is in the background",
    popupsBlocked: "Your browser is blocking pop-ups. Allow notifications for this site in its settings.",
    businessSection: "Business",
    businessHint: "Shown on the sign-in page and receipts",
    businessName: "Business name",
    saveName: "Save name",
    nameUpdated: "Name updated.",
    businessLogo: "Business logo",
    uploadLogo: "Upload logo",
    resetLogo: "Reset logo",
    logoUpdated: "Logo updated.",
    logoRestored: "Default logo restored.",
    timeAndCurrency: "Time zone and currency",
    teamSection: "Team",
    teamHint: "Staff accounts and what each person can do",
    helpSection: "Help",
    sending: "Sending…",
    calculator: "Calculator",
    clearAll: "Clear",
    deleteDigit: "Delete last digit",
    divide: "Divide",
    multiply: "Multiply",
    subtract: "Subtract",
    addition: "Add",
    equals: "Equals",
    copyAnswer: "Copy answer",
    noAnswer: "No answer",
    cart: "Cart",
    cartEmpty: "Use + on a product to add it",
    removeFromCart: "Remove",
    enterQuantity: "Enter a quantity",
    cartUpgrade: "To sell several products together, run database.sql in the Supabase SQL Editor. Until then, sell one product at a time.",
    updateReady: "A new version is ready.",
    updateNow: "Update now",
    onlyLeft: "Only {n} left",
    navDaily: "Daily work",
    navStock: "Stock and menu",
    noEntries: "No entries yet",
    showPassword: "Show password",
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
    search: "Search...",
    description: "Description",
    notes: "Notes",
    optional: "optional",
    filter: "Filter",
    all: "All",
    history: "History",
    recentSubmissions: "Recent submissions",
    waitingApproval: "Waiting for approval",
    received: "Received",
    inProgress: "In Progress",
    ready: "Ready",
    completed: "Completed",
    startProduction: "Start Production",
    markReady: "Mark Ready",
    completeOrder: "Complete Order",
    decline: "Decline",
    bakeryGuard: import.meta.env.VITE_BUSINESS_NAME,
    menuPrice: "Menu Price",
    tag: "Tag",
    uom: "UOM",
    addItem: "Add item",
    editItem: "Edit Item",
    availableStock: "Available Stock",
    noStock: "No products in stock.",
    totalValue: "Total Value",
    removeProductConfirm: "Remove this product from the menu?",
    menuEmpty: "Your menu is empty.",
    item: "Item",
    unit: "Unit",
    confirmDeleteItem: "Are you sure you want to delete this item?",
    todayProduction: "Batches today",
    todayCollected: "Collected today",
    personalPerformance: "Personal Performance",
    mySales: "Sales today",
    myProduction: "Approved batches",
    rejected: "Rejected",
    lockDay: "Lock day",
    unlockDay: "Unlock day",
    confirmLockDay: "Lock the day? You cannot unlock it yourself.",
    dayLocked: "This day is locked",
    needsOtherReviewer: "Someone else must approve your batch",
    priceLocked: "Day closed. Only the owner can change prices.",
    leftovers: "Leftovers",
    error: "Error",
    syncError: "Production request failed. Please check your internet connection.",
    auditReport: "Audit report",
    totalSales: "Total sales",
    netProfit: "Net profit",
    breakdown: "Breakdown",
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
    print: "Print",
    thankYou: "Thank you for your business!",
    orderNumber: "Order #",
    cleaning: "Cleaning & Supplies",
    transport: "Transport / Delivery",
    utilities: "Utilities",
    maintenance: "Maintenance",
    misc: "Miscellaneous",
    appearance: "Appearance",
    account: "Account",
    about: "About",
    version: "Version",
    operational: "Operational",
    copyright: "© 2026 SiawaHub • All rights reserved",
    productMenu: "Product Menu",
    addProduct: "Add product",
    menu: "Menu",
    portal: "Portal",
    stockAlerts: "Stock alerts",
    performance: "Performance",
    ledger: "Ledger",
    noSales: "No sales recorded.",
    noExpenses: "No expenses recorded.",
    noDescription: "No description",
    rev: "Rev:",
    exp: "Exp:",
    by: "by",
    readyFirstBatch: "Ready for your first batch",
    batchReviewTitle: "Batch approval",
    batchReviewHelp: "Select a product, enter the quantity and submit the batch. It becomes available for sale after approval.",
    ingredient: "Ingredient",
    packaging: "Packaging",
    equipment: "Equipment",
    egFlour: "e.g. Flour",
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
    enableNotifications: "Enable Notifications",
    categoryBread: "Bread",
    categoryPastry: "Pastry & Cake",
    categoryDrink: "Drinks",
    categoryMeals: "Meals",
    categorySnacks: "Snacks",
    categoryCookiesBiscuits: "Cookies & Biscuits",
    categoryOther: "Other",
    allCategories: "All Categories",
    close: "Close",
    minStock: "Min stock",
    newPrice: "New Price",
    noPendingRequests: "No pending change requests",
    syncing: "Syncing Data...",
    saveSuccessful: "Saved successfully",
    hide: "Hide",
    showFullBreakdown: "Show Full Breakdown",
    clickToExpand: "Click to expand",
    waste: "Waste",
    addWaste: "Add waste",
    selectCategory: "Select category",
    recordWaste: "Record waste",
    productionTargets: "Targets",
    setTarget: "Set target",
    actual: "Actual",
    target: "Target",
    variance: "Variance",
    reason: "Reason",
    remaining: "Remaining",
    shopOpen: "Shop open",
    shopClosed: "Shop closed",
    at: "at",
    items: "items",
    permissions: "Permissions",
    pageAccess: "Page access",
    pendingApprovals: "Approvals",
    noPendingApprovals: "No pending approvals.",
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
    yes: "አዎ",
    no: "አይ",
    action: "ተግባር",
    page: "ገጽ",
    features: "ተግባራት",
    byRole: "በሥራ ድርሻ",
    byPerson: "በሰው",
    needs: "የሚያስፈልገው",
    pageOff: "ገጹ ተዘግቷል",
    person: "ሰው",
    roleSetting: "የሥራ ድርሻ ቅንብር",
    changed: "ተቀይሯል",
    useRoleSettings: "የሥራ ድርሻውን ቅንብር ተጠቀም",
    permissionHint: "ለመቀየር አዎ ወይም አይ ይምረጡ። ለውጡ ወዲያውኑ ይቀመጣል።",
    permissionNote: "ባለቤቱ ሁልጊዜ ሙሉ መዳረሻ አለው። ዋና ገጽና ቅንብሮች ለሁሉም ክፍት ናቸው። ፈቃዶችን መክፈት የሚችለው ባለቤቱ ብቻ ነው።",
    personHint: "እዚህ የሚደረግ ለውጥ ለዚህ ሰው ብቻ ነው፤ የሥራ ድርሻው ቅንብር ቢቀየርም ይቆያል።",
    noStaffYet: "ለአንድ ሰው ፈቃድ ለመስጠት መጀመሪያ ሠራተኛ ይጨምሩ።",
    permissionsUpgrade: "ፈቃዶችን እዚህ ለማስተዳደር database.sql በSupabase SQL Editor ያስኪዱ።",
    priceNotAllowed: "ዋጋ መቀየር አይችሉም",
    submitBatch: "ዙሩን አስገባ",
    materialsUsed: "ጥቅም ላይ የዋለ ጥሬ ዕቃ",
    inStock: "በክምችት",
    approvedToday: "ዛሬ የጸደቀ",
    targetsMet: "የተሟሉ ግቦች",
    cannotSubmit: "ይህን ገጽ ማየት ይችላሉ፤ ዙር ማስገባት ግን አይችሉም።",
    summary: "ማጠቃለያ",
    unitsSold: "የተሸጡ ብዛት",
    wasteValue: "የብክነት ዋጋ",
    type: "ዓይነት",
    soldBy: "የሸጠው",
    created: "የተዘጋጀበት",
    exportReport: "ሪፖርት አውርድ",
    exportSheet: "Excel (CSV)",
    exportPdf: "አትም ወይም እንደ PDF አስቀምጥ",
    fromDate: "ከ",
    toDate: "እስከ",
    loadingReport: "መዝገቦች በመጫን ላይ…",
    noReportRecords: "ለእነዚህ ቀናት መዝገብ የለም",
    exportUnsynced: "ይህ የተቀመጡ ወይም ያልተላኩ ግቤቶችን ያካትታል። ለመጨረሻ ቁጥሮች እንደገና ይገናኙ።",
    accountHint: "ፎቶዎ፣ ስምዎና የሥራ ድርሻዎ",
    displaySection: "ገጽታና ቋንቋ",
    displayHint: "መተግበሪያው በዚህ መሣሪያ ላይ የሚታይበት ሁኔታ",
    languageLabel: "ቋንቋ",
    notificationsHint: "ስለ ትዕዛዝ፣ ምርት፣ ክምችት፣ ብክነትና መልዕክት ማሳወቂያ",
    notificationsSwitch: "በዚህ መሣሪያ ላይ ማሳወቂያዎች",
    notificationsOn: "በርቷል። አዲስ ማሳወቂያዎች በደወሉ ስር ይታያሉ።",
    notificationsOff: "ጠፍቷል። ይህ መሣሪያ ማሳወቂያ አያሳይም።",
    popups: "መተግበሪያው ከበስተጀርባ ሲሆን የሚታዩ ማሳወቂያዎች",
    popupsBlocked: "ብሮውዘርዎ ማሳወቂያዎችን እየከለከለ ነው። በቅንብሮቹ ውስጥ ለዚህ ድረ-ገጽ ይፍቀዱ።",
    businessSection: "ንግድ",
    businessHint: "በመግቢያ ገጹና በደረሰኞች ላይ ይታያል",
    businessName: "የንግዱ ስም",
    saveName: "ስሙን አስቀምጥ",
    nameUpdated: "ስሙ ተቀይሯል።",
    businessLogo: "የንግዱ ሎጎ",
    uploadLogo: "ሎጎ ጫን",
    resetLogo: "ሎጎውን መልስ",
    logoUpdated: "ሎጎው ተቀይሯል።",
    logoRestored: "ነባሩ ሎጎ ተመልሷል።",
    timeAndCurrency: "የሰዓት ሰቅና ገንዘብ",
    teamSection: "ቡድን",
    teamHint: "የሠራተኞች መለያና የእያንዳንዱ ፈቃድ",
    helpSection: "እገዛ",
    sending: "በመላክ ላይ…",
    calculator: "ማስያ",
    clearAll: "አጽዳ",
    deleteDigit: "የመጨረሻውን አሃዝ ሰርዝ",
    divide: "አካፍል",
    multiply: "አባዛ",
    subtract: "ቀንስ",
    addition: "ደምር",
    equals: "እኩል ይሆናል",
    copyAnswer: "ውጤቱን ቅዳ",
    noAnswer: "ውጤት የለም",
    cart: "ቅርጫት",
    cartEmpty: "ለመጨመር በምርቱ ላይ + ይንኩ",
    removeFromCart: "አስወግድ",
    enterQuantity: "ብዛት ያስገቡ",
    cartUpgrade: "ብዙ ምርቶችን አንድ ላይ ለመሸጥ database.sql በSupabase SQL Editor ያስኪዱ። እስከዚያው አንድ በአንድ ይሽጡ።",
    updateReady: "አዲስ ስሪት ተዘጋጅቷል።",
    updateNow: "አሁን አዘምን",
    onlyLeft: "{n} ብቻ ቀርቷል",
    navDaily: "የዕለት ሥራ",
    navStock: "ክምችት እና ምርቶች",
    noEntries: "እስካሁን ምንም መዝገብ የለም",
    showPassword: "የይለፍ ቃል አሳይ",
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
    search: "ፈልግ...",
    description: "መግለጫ",
    notes: "ማስታወሻ",
    optional: "አማራጭ",
    filter: "አጣራ",
    all: "ሁሉም",
    history: "ታሪክ",
    recentSubmissions: "የቅርብ ጊዜ ግቤቶች",
    waitingApproval: "ማረጋገጫ ይጠበቃል",
    received: "ተቀባይነት አግኝቷል",
    inProgress: "በሂደት ላይ",
    ready: "ዝግጁ",
    completed: "ተጠናቋል",
    startProduction: "ምርት ጀምር",
    markReady: "ዝግጁ መሆኑን አሳውቅ",
    completeOrder: "ትዕዛዙን አከናውን",
    decline: "ሰርዝ",
    bakeryGuard: import.meta.env.VITE_BUSINESS_NAME,
    menuPrice: "የሱቅ ዋጋ",
    tag: "መለያ",
    uom: "መመዘኛ",
    addItem: "ዕቃ ጨምር",
    editItem: "ዕቃ አስተካክል",
    availableStock: "ያለ ክምችት",
    noStock: "በክምችት ውስጥ ምንም ምርት የለም።",
    totalValue: "ጠቅላላ ዋጋ",
    removeProductConfirm: "ይህን ምርት ከዝርዝሩ ውስጥ ያስወግዱ?",
    menuEmpty: "የምርት ዝርዝርዎ ባዶ ነው።",
    item: "ዕቃ",
    unit: "መመዘኛ",
    confirmDeleteItem: "እርግጠኛ ነዎት ይህንን ዕቃ መሰረዝ ይፈልጋሉ?",
    todayProduction: "የዛሬ ምርት",
    todayCollected: "የዛሬ ስብስብ",
    personalPerformance: "የግል አፈጻጸም",
    mySales: "የእኔ ሽያጭ",
    myProduction: "የእኔ ምርት",
    rejected: "ተቀባይነት የሌለው",
    lockDay: "ቀኑን ዝጋ",
    unlockDay: "ቀኑን ክፈት",
    confirmLockDay: "ቀኑ ይዘጋ? እርስዎ መልሰው መክፈት አይችሉም።",
    dayLocked: "ይህ ቀን ተዘግቷል",
    needsOtherReviewer: "ያስገቡትን ምርት ሌላ ሰው ማጽደቅ አለበት",
    priceLocked: "ቀኑ ተዘግቷል። ዋጋ መቀየር የሚችለው ባለቤቱ ብቻ ነው።",
    leftovers: "የተረፉ ምርቶች",
    error: "ስህተት",
    syncError: "የምርት ጥያቄው አልተሳካም። እባክዎ የበይነመረብ ግንኙነትዎን ያረጋግጡ።",
    auditReport: "የኦዲት ሪፖርት",
    totalSales: "ጠቅላላ ሽያጭ",
    netProfit: "የተጣራ ትርፍ",
    breakdown: "ዝርዝር",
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
    print: "አትም",
    thankYou: "ስለገዙልን እናመሰግናለን!",
    orderNumber: "ትዕዛዝ ቁጥር",
    cleaning: "ጽዳት እና አቅርቦቶች",
    transport: "ትራንስፖርት / አቅርቦት",
    utilities: "መገልገያዎች",
    maintenance: "ጥገና",
    misc: "የተለያዩ",
    appearance: "መልክ",
    account: "መለያ",
    about: "ስለ አፕሊኬሽኑ",
    version: "ስሪት",
    operational: "በስራ ላይ",
    copyright: "© 2026 SiawaHub • መብቱ በህግ የተጠበቀ ነው",
    productMenu: "የምርት ዝርዝር",
    addProduct: "ምርት ጨምር",
    menu: "ሜኑ",
    portal: "ፖርታል",
    stockAlerts: "የክምችት ማሳወቂያ",
    performance: "አፈጻጸም",
    ledger: "ሌጀር",
    noSales: "ምንም ሽያጭ አልተመዘገበም",
    noExpenses: "ምንም ወጪ አልተመዘገበም",
    noDescription: "ምንም መግለጫ የለም",
    rev: "ገቢ፡",
    exp: "ወጪ፡",
    by: "በ",
    readyFirstBatch: "ለመጀመሪያው ምርት ዝግጁ",
    batchReviewTitle: "የምርት ማረጋገጫ",
    batchReviewHelp: "ምርት ይምረጡ፣ ብዛቱን ያስገቡና ለማረጋገጥ ይላኩ። ምርቱ ለሽያጭ የሚቀርበው ከተረጋገጠ በኋላ ነው።",
    ingredient: "ግብዓት",
    packaging: "ማሸጊያ",
    equipment: "መሣሪያ",
    egFlour: "ምሳሌ፡ ዱቄት",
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
    enableNotifications: "ማሳወቂያዎችን ፍቀድ",
    categoryBread: "ዳቦ",
    categoryPastry: "ኬክ እና ፓስትሪ",
    categoryDrink: "መጠጥ",
    categoryMeals: "ምግብ",
    categorySnacks: "መክሰስ",
    categoryCookiesBiscuits: "ኩኪስ እና ብስኩት",
    categoryOther: "ሌላ",
    allCategories: "ሁሉም",
    close: "ዝጋ",
    minStock: "ዝቅተኛ ክምችት",
    newPrice: "አዲስ ዋጋ",
    noPendingRequests: "ምንም ያልጸደቁ የለውጥ ጥያቄዎች የሉም",
    syncing: "መረጃ በመመሳሰል ላይ...",
    saveSuccessful: "በተሳካ ሁኔታ ተቀምጧል",
    hide: "ደብቅ",
    showFullBreakdown: "ሙሉ ዝርዝር አሳይ",
    clickToExpand: "ለማስፋት ይጫኑ",
    waste: "ብክነት",
    addWaste: "ብክነት ጨምር",
    selectCategory: "መደብ ይምረጡ",
    recordWaste: "ብክነት መዝግብ",
    productionTargets: "የምርት ግቦች",
    setTarget: "ግብ አስቀምጥ",
    actual: "ትክክለኛው",
    target: "ግብ",
    variance: "ልዩነት",
    reason: "ምክንያት",
    remaining: "የቀረ",
    shopOpen: "ሱቅ ክፍት ነው",
    shopClosed: "ሱቅ ተዘግቷል",
    at: "በ",
    items: "ምርቶች",
    permissions: "ፈቃዶች",
    pageAccess: "የገጽ መዳረሻ",
    pendingApprovals: "እንዲረጋገጡ የሚጠብቁ",
    noPendingApprovals: "ምንም የሚረጋገጥ የለም።",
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
    yes: "Eeyyee",
    no: "Lakki",
    action: "Gocha",
    page: "Fuula",
    features: "Hojiiwwan",
    byRole: "Gahee hojiitiin",
    byPerson: "Namaan",
    needs: "Barbaachisa",
    pageOff: "Fuulli cufaadha",
    person: "Nama",
    roleSetting: "Qindaa’ina gahee",
    changed: "Jijjiirame",
    useRoleSettings: "Qindaa’ina gahee fayyadami",
    permissionHint: "Jijjiiruuf Eeyyee ykn Lakki filadhu. Jijjiiramni battalumatti kuufama.",
    permissionNote: "Abbaan qabeenyaa yeroo hunda hayyama guutuu qaba. Manaa fi Qindaa’inni hundaaf banaadha. Hayyamoota banuu kan danda’u abbaa qabeenyaa qofa.",
    personHint: "Jijjiiramni asitti godhamu nama kana qofaaf; yoo qindaa’inni gahee jijjiiramellee ni tura.",
    noStaffYet: "Nama tokkoof hayyama kennuuf hojjetaa dabali.",
    permissionsUpgrade: "Hayyamoota asitti bulchuuf database.sql Supabase SQL Editor keessatti hojjechiisi.",
    priceNotAllowed: "Gatii jijjiiruu hin dandeessu",
    submitBatch: "Oomisha galchi",
    materialsUsed: "Meeshaalee fayyadaman",
    inStock: "kuusaa keessa",
    approvedToday: "Har’a kan mirkanaa’e",
    targetsMet: "Galmoota guutaman",
    cannotSubmit: "Fuula kana ilaaluu dandeessa, oomisha galchuu garuu hin dandeessu.",
    summary: "Cuunfaa",
    unitsSold: "Baay’ina gurgurame",
    wasteValue: "Gatii qisaasamaa",
    type: "Gosa",
    soldBy: "Kan gurgure",
    created: "Kan qophaa’e",
    exportReport: "Gabaasa baasi",
    exportSheet: "Excel (CSV)",
    exportPdf: "Maxxansi ykn PDF gochuun kuusi",
    fromDate: "Irraa",
    toDate: "Hanga",
    loadingReport: "Galmeewwan fe’amaa jiru…",
    noReportRecords: "Guyyoota kanaaf galmeen hin jiru",
    exportUnsynced: "Kun galmeewwan kuufaman ykn hin ergamin of keessaa qaba. Lakkoofsa xumuraaf deebi’ii wal qunnami.",
    accountHint: "Suuraa, maqaa fi gahee hojii kee",
    displaySection: "Bifa fi afaan",
    displayHint: "Akkaataa appiin meeshaa kana irratti mul’atu",
    languageLabel: "Afaan",
    notificationsHint: "Beeksisa ajajaa, oomishaa, kuusaa, qisaasamaa fi ergaa",
    notificationsSwitch: "Beeksisa meeshaa kana irratti",
    notificationsOn: "Banaadha. Beeksisni haaraan bilbila jalatti mul’ata.",
    notificationsOff: "Cufaadha. Meeshaan kun beeksisa hin agarsiisu.",
    popups: "Beeksisa yeroo appiin duubaan jiru",
    popupsBlocked: "Browserri kee beeksisa dhorkaa jira. Qindaa’ina isaa keessatti marsariitii kanaaf hayyami.",
    businessSection: "Daldala",
    businessHint: "Fuula seensaa fi nagahee irratti mul’ata",
    businessName: "Maqaa daldalaa",
    saveName: "Maqaa kuusi",
    nameUpdated: "Maqaan haaromfameera.",
    businessLogo: "Mallattoo daldalaa",
    uploadLogo: "Mallattoo fe’i",
    resetLogo: "Mallattoo deebisi",
    logoUpdated: "Mallattoon haaromfameera.",
    logoRestored: "Mallattoon durtii deebi’eera.",
    timeAndCurrency: "Sa’aatii fi maallaqa",
    teamSection: "Garee",
    teamHint: "Akkaawuntii hojjettootaa fi hayyama tokkoon tokkoon isaanii",
    helpSection: "Gargaarsa",
    sending: "Ergaa jira…",
    calculator: "Herregduu",
    clearAll: "Haqi",
    deleteDigit: "Lakkoofsa dhumaa haqi",
    divide: "Hiri",
    multiply: "Baay’isi",
    subtract: "Hir’isi",
    addition: "Ida’i",
    equals: "Walqixa",
    copyAnswer: "Deebii garagalchi",
    noAnswer: "Deebiin hin jiru",
    cart: "Guuboo",
    cartEmpty: "Dabaluuf oomisha irratti + tuqi",
    removeFromCart: "Haqi",
    enterQuantity: "Baay’ina galchi",
    cartUpgrade: "Oomishaalee hedduu waliin gurguruuf database.sql Supabase SQL Editor keessatti hojjechiisi. Hanga sanatti tokko tokkoon gurguri.",
    updateReady: "Gosti haaraan qophaa’eera.",
    updateNow: "Amma haaromsi",
    onlyLeft: "{n} qofa hafe",
    navDaily: "Hojii guyyaa",
    navStock: "Kuusaa fi oomishaalee",
    noEntries: "Hanga ammaatti galmeen hin jiru",
    showPassword: "Jecha icciitii agarsiisi",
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
    search: "Barbaadi...",
    description: "Ibsa",
    notes: "Yaada",
    optional: "filannoo",
    filter: "Gola",
    all: "Hunda",
    history: "Seenaa",
    recentSubmissions: "Galmeewwan Dhiyoo",
    waitingApproval: "Mirkaneessa eeggachaa jira",
    received: "Fudhatameera",
    inProgress: "Hojii irra jira",
    ready: "Qophaa'eera",
    completed: "Xumurameera",
    startProduction: "Oomisha Jalqabi",
    markReady: "Qophaahuu isaa mirkaneessi",
    completeOrder: "Ajaja Xumuri",
    decline: "Haqi",
    bakeryGuard: import.meta.env.VITE_BUSINESS_NAME,
    menuPrice: "Gatii Meenuu",
    tag: "Meqaa",
    uom: "Saffisa",
    addItem: "Meesshaa Dabali",
    editItem: "Meesshaa Gulaali",
    availableStock: "Kuusaa Jiru",
    noStock: "Oomishi kuusaa keessa hin jiru.",
    totalValue: "Gatii Waliigalaa",
    removeProductConfirm: "Oomisha kana meenuu keessaa haquu barbaaddu?",
    menuEmpty: "Meenuun kee duwwaa dha.",
    item: "Meesshaa",
    unit: "Safartuu",
    confirmDeleteItem: "Meesshaa kana haquun kee mirkanaa'aadhaa?",
    todayProduction: "Oomisha Har'aa",
    todayCollected: "Gurgurtaa Har'aa",
    personalPerformance: "Raawwii koo",
    mySales: "Gurgurtaa koo",
    myProduction: "Oomisha koo",
    rejected: "Kufaa",
    lockDay: "Guyyaa Cufi",
    unlockDay: "Guyyaa Bani",
    confirmLockDay: "Guyyaan haa cufamuu? Ofii keetii deebistee banuu hin dandeessu.",
    dayLocked: "Guyyaan kun cufameera",
    needsOtherReviewer: "Oomisha keessan namni biraa mirkaneessuu qaba",
    priceLocked: "Guyyaan cufameera. Gatii jijjiiruu kan danda'u abbaa qabeenyaa qofa.",
    leftovers: "Hambaalee",
    error: "Dogoggora",
    syncError: "Gaaffiin oomishaa hin milkoofne. Interneetii kee mirkaneessi.",
    auditReport: "Gabaasa Oodiitii",
    totalSales: "Gurgurtaa Waliigalaa",
    netProfit: "Bu'aa Qulqulluu",
    breakdown: "Ibsa Guutuu",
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
    print: "Maxxansi",
    thankYou: "Nu filachuu keessaniif galatoomaa!",
    orderNumber: "Lakkoofsa Ajajaa #",
    cleaning: "Qulqulleessuu",
    transport: "Geejjiba",
    utilities: "Tajaajila Bu'uraa",
    maintenance: "Suphaa",
    misc: "Kanneen biroo",
    appearance: "Bifa",
    account: "Akkaawuntii",
    about: "Waa’ee Appii",
    version: "Viraajinii",
    operational: "Hojii irra jira",
    copyright: "© 2026 SiawaHub • Mirgi hunduu eegamaadha",
    productMenu: "Meenuu Oomishaa",
    addProduct: "Oomisha Dabali",
    menu: "Meenuu",
    portal: "Poortaalii",
    stockAlerts: "Beeksisa Kuusaa",
    performance: "Raawwii",
    ledger: "Lejeerii",
    noSales: "Gurgurtaan hin galmeeffamne",
    noExpenses: "Baasiin hin galmeeffamne",
    noDescription: "Ibsi hin jiru",
    rev: "Gali:",
    exp: "Baasii:",
    by: "tiin",
    readyFirstBatch: "Oomisha jalqabaaf qophii",
    batchReviewTitle: "Mirkaneessa oomishaa",
    batchReviewHelp: "Oomisha filadhu, baay’ina galchiitii ergi. Erga mirkanaa’ee booda gurgurtaaf dhiyaata.",
    ingredient: "Galtee",
    packaging: "Paakeejingii",
    equipment: "Meeshaalee",
    egFlour: "fkn. Daakuu",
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
    enableNotifications: "Beeksisa hayyami",
    categoryBread: "Daabboo",
    categoryPastry: "Keekii",
    categoryDrink: "Dhugaatii",
    categoryMeals: "Nyaata",
    categorySnacks: "Snacks",
    categoryCookiesBiscuits: "Kuukiisii fi Biskutii",
    categoryOther: "Kan biroo",
    allCategories: "Hundaa",
    close: "Cufi",
    minStock: "Kuusaa Xiqqaa",
    newPrice: "Gatii Haaraa",
    noPendingRequests: "Gaaffiin jijjiiramaa eeggachaa jiru hin jiru",
    syncing: "Walsimsiisaa jira...",
    saveSuccessful: "Milkaa’inaan kuusameera",
    hide: "Dhoksi",
    showFullBreakdown: "Guutuu Agarsiisi",
    clickToExpand: "Bal'isuuf cuqaasi",
    waste: "Qisaasama",
    addWaste: "Qisaasama dabali",
    selectCategory: "Ramaddii filadhu",
    recordWaste: "Qisaasama Galmeessi",
    productionTargets: "Galma",
    setTarget: "Targetii Kaayi",
    actual: "Actual",
    target: "Target",
    variance: "Variance",
    reason: "Sababa",
    remaining: "Kan Hafe",
    shopOpen: "Shop open",
    shopClosed: "Shop closed",
    at: "tti",
    items: "Meeshaalee",
    permissions: "Hayyamoota",
    pageAccess: "Hayyama fuulaa",
    pendingApprovals: "Mirkaneessa Eeggachaa",
    noPendingApprovals: "Mirkaneessa Eeggachaa Hin Jiru",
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
