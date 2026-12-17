const STORAGE_KEY = "incomeExpenseTransactions";
const THEME_KEY = "incomeExpenseTheme";
const BASE_CURRENCY = "INR";
const FIELD_NAMES = ["description", "amount", "type", "category", "date"];

const form = document.getElementById("transaction-form");
const formMessage = document.getElementById("form-message");
const totalIncomeText = document.getElementById("total-income");
const totalExpensesText = document.getElementById("total-expenses");
const availableBalanceText = document.getElementById("available-balance");
const emptyState = document.getElementById("empty-state");
const transactionList = document.getElementById("transaction-list");
const filterButtons = document.querySelectorAll(".filter-btn");
const dateInput = document.getElementById("date");
const themeToggle = document.getElementById("theme-toggle");
const categoryList = document.getElementById("category-list");
const categoryEmpty = document.getElementById("category-empty");
const exportButton = document.getElementById("export-button");
const exportMessage = document.getElementById("export-message");
const currencySelect = document.getElementById("currency-select");
const currencyResult = document.getElementById("currency-result");
const currencyError = document.getElementById("currency-error");

let transactions = loadTransactions();
let currentFilter = "all";
let exchangeRate = null;

function loadTransactions() {
  const savedText = localStorage.getItem(STORAGE_KEY);

  if (savedText === null) {
    return [];
  }

  return JSON.parse(savedText);
}

function saveTransactions() {
  const transactionsText = JSON.stringify(transactions);
  localStorage.setItem(STORAGE_KEY, transactionsText);
}

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setDefaultDate() {
  dateInput.value = getTodayDate();
}

function showError(fieldName, message) {
  document.getElementById(`${fieldName}-error`).textContent = message;
  document.getElementById(fieldName).classList.add("input-error");
}

function clearErrors() {
  FIELD_NAMES.forEach((fieldName) => {
    document.getElementById(`${fieldName}-error`).textContent = "";
    document.getElementById(fieldName).classList.remove("input-error");
  });
}

function validateForm(formValues) {
  clearErrors();
  let isValid = true;

  if (formValues.description === "") {
    showError("description", "Please enter a description.");
    isValid = false;
  }

  if (formValues.amountText === "") {
    showError("amount", "Please enter an amount.");
    isValid = false;
  } else if (formValues.amount <= 0 || Number.isNaN(formValues.amount)) {
    showError("amount", "Amount must be greater than zero.");
    isValid = false;
  }

  if (formValues.type === "") {
    showError("type", "Please choose Income or Expense.");
    isValid = false;
  }

  if (formValues.category === "") {
    showError("category", "Please choose a category.");
    isValid = false;
  }

  if (formValues.date === "") {
    showError("date", "Please choose a date.");
    isValid = false;
  }

  return isValid;
}

function readFormValues() {
  const amountText = document.getElementById("amount").value.trim();

  return {
    description: document.getElementById("description").value.trim(),
    amountText: amountText,
    amount: Number(amountText),
    type: document.getElementById("type").value,
    category: document.getElementById("category").value,
    date: document.getElementById("date").value
  };
}

function handleFormSubmit(event) {
  event.preventDefault();
  formMessage.textContent = "";

  const formValues = readFormValues();

  if (!validateForm(formValues)) {
    return;
  }

  const newTransaction = {
    id: Date.now(),
    description: formValues.description,
    amount: formValues.amount,
    type: formValues.type,
    category: formValues.category,
    date: formValues.date
  };

  transactions.push(newTransaction);
  saveTransactions();
  refreshScreen();

  form.reset();
  setDefaultDate();
  formMessage.textContent = "Transaction added successfully.";
}

function calculateTotal(type) {
  return transactions
    .filter((transaction) => transaction.type === type)
    .reduce((sum, transaction) => sum + transaction.amount, 0);
}

function getAvailableBalance() {
  return calculateTotal("income") - calculateTotal("expense");
}

function renderSummary() {
  const totalIncome = calculateTotal("income");
  const totalExpenses = calculateTotal("expense");

  totalIncomeText.textContent = totalIncome.toFixed(2);
  totalExpensesText.textContent = totalExpenses.toFixed(2);
  availableBalanceText.textContent = getAvailableBalance().toFixed(2);
}

function sortByLatestFirst(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) {
      return b.date.localeCompare(a.date);
    }
    return b.id - a.id;
  });
}

function getVisibleTransactions() {
  const sortedTransactions = sortByLatestFirst(transactions);

  return sortedTransactions.filter((transaction) => {
    return currentFilter === "all" || transaction.type === currentFilter;
  });
}

function createTransactionItem(transaction) {
  const item = document.createElement("li");
  item.classList.add("transaction-item", transaction.type);

  const details = document.createElement("div");
  details.classList.add("transaction-details");

  const description = document.createElement("strong");
  description.textContent = transaction.description;

  const meta = document.createElement("span");
  meta.classList.add("transaction-meta");
  meta.textContent = `${transaction.category} · ${transaction.date} · ${transaction.type}`;

  details.appendChild(description);
  details.appendChild(meta);

  const amount = document.createElement("span");
  amount.classList.add("transaction-amount");
  const sign = transaction.type === "income" ? "+" : "-";
  amount.textContent = `${sign}${transaction.amount.toFixed(2)}`;

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.classList.add("delete-btn");
  deleteButton.textContent = "Delete";
  deleteButton.addEventListener("click", () => {
    deleteTransaction(transaction.id);
  });

  item.appendChild(details);
  item.appendChild(amount);
  item.appendChild(deleteButton);

  return item;
}

function renderTransactions() {
  transactionList.textContent = "";

  const visibleTransactions = getVisibleTransactions();

  visibleTransactions.forEach((transaction) => {
    const item = createTransactionItem(transaction);
    transactionList.appendChild(item);
  });

  if (transactions.length === 0) {
    emptyState.classList.remove("hidden");
  } else {
    emptyState.classList.add("hidden");
  }
}

function deleteTransaction(idToDelete) {
  transactions = transactions.filter((transaction) => transaction.id !== idToDelete);
  saveTransactions();
  refreshScreen();
}

function handleFilterClick(event) {
  const clickedButton = event.currentTarget;
  currentFilter = clickedButton.dataset.filter;

  filterButtons.forEach((button) => {
    button.classList.toggle("active", button === clickedButton);
  });

  renderTransactions();
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  applyTheme(savedTheme === "dark" ? "dark" : "light");
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  themeToggle.textContent = isDark ? "Light mode" : "Dark mode";
  localStorage.setItem(THEME_KEY, theme);
}

function handleThemeToggle() {
  const isDark = document.body.classList.contains("dark-mode");
  applyTheme(isDark ? "light" : "dark");
}

function calculateCategoryTotals() {
  const totals = {};

  transactions.forEach((transaction) => {
    if (transaction.type === "expense") {
      totals[transaction.category] = (totals[transaction.category] || 0) + transaction.amount;
    }
  });

  return totals;
}

function renderCategorySummary() {
  categoryList.textContent = "";

  const totals = calculateCategoryTotals();
  const categoryNames = Object.keys(totals);
  const highestTotal = Math.max(0, ...Object.values(totals));

  categoryEmpty.classList.toggle("hidden", categoryNames.length > 0);

  categoryNames.forEach((name) => {
    const total = totals[name];

    const item = document.createElement("li");

    const labelRow = document.createElement("div");
    labelRow.classList.add("category-row");

    const nameText = document.createElement("span");
    nameText.textContent = name;

    const amountText = document.createElement("span");
    amountText.textContent = total.toFixed(2);

    labelRow.appendChild(nameText);
    labelRow.appendChild(amountText);

    const barTrack = document.createElement("div");
    barTrack.classList.add("bar-track");

    const bar = document.createElement("div");
    bar.classList.add("bar-fill");
    bar.style.width = `${(total / highestTotal) * 100}%`;

    barTrack.appendChild(bar);
    item.appendChild(labelRow);
    item.appendChild(barTrack);
    categoryList.appendChild(item);
  });
}

function escapeCsvValue(value) {
  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function createCsvText() {
  const headerLine = "Date,Description,Category,Type,Amount";

  const rowLines = transactions.map((transaction) => {
    const values = [
      transaction.date,
      transaction.description,
      transaction.category,
      transaction.type,
      transaction.amount.toFixed(2)
    ];
    return values.map(escapeCsvValue).join(",");
  });

  return [headerLine, ...rowLines].join("\n");
}

function handleExportClick() {
  if (transactions.length === 0) {
    exportMessage.textContent = "There are no transactions to export.";
    return;
  }

  const csvText = createCsvText();
  const csvFile = new Blob([csvText], { type: "text/csv" });
  const downloadLink = document.createElement("a");

  downloadLink.href = URL.createObjectURL(csvFile);
  downloadLink.download = "transactions.csv";
  downloadLink.click();
  URL.revokeObjectURL(downloadLink.href);

  exportMessage.textContent = "CSV file downloaded.";
}

async function fetchExchangeRate(targetCurrency) {
  const url = `https://api.frankfurter.dev/v1/latest?base=${BASE_CURRENCY}&symbols=${targetCurrency}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Exchange rate request failed with status ${response.status}`);
  }

  const data = await response.json();
  return { rate: data.rates[targetCurrency], date: data.date };
}

async function handleCurrencyChange() {
  const targetCurrency = currencySelect.value;
  currencyError.textContent = "";
  currencyResult.textContent = "Loading exchange rate...";

  try {
    const latestRate = await fetchExchangeRate(targetCurrency);
    exchangeRate = { code: targetCurrency, rate: latestRate.rate, date: latestRate.date };
    renderConvertedBalance();
  } catch (error) {
    exchangeRate = null;
    currencyResult.textContent = "";
    currencyError.textContent = "Could not load the exchange rate. Please check your connection and try again.";
  }
}

function renderConvertedBalance() {
  if (exchangeRate === null) {
    return;
  }

  const convertedBalance = getAvailableBalance() * exchangeRate.rate;
  currencyResult.textContent =
    `Balance in ${exchangeRate.code}: ${convertedBalance.toFixed(2)} (rate from ${exchangeRate.date})`;
}

function refreshScreen() {
  renderSummary();
  renderCategorySummary();
  renderTransactions();
  renderConvertedBalance();
}

form.addEventListener("submit", handleFormSubmit);

filterButtons.forEach((button) => {
  button.addEventListener("click", handleFilterClick);
});

themeToggle.addEventListener("click", handleThemeToggle);
exportButton.addEventListener("click", handleExportClick);
currencySelect.addEventListener("change", handleCurrencyChange);

loadTheme();
setDefaultDate();
refreshScreen();
handleCurrencyChange();