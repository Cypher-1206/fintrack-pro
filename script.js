let transactions = [];
let cashFlowChart = null;

const conversionRates = {
  INR: 1,
  USD: 0.012,
  EUR: 0.011,
  GBP: 0.0095,
  JPY: 1.75
};

const currencySymbols = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥"
};


function loadTransactions() {
  const stored = localStorage.getItem("transactions");
  transactions = stored ? JSON.parse(stored) : [];
}

function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

// ===== DARK MODE =====
if (localStorage.getItem("darkMode") === "true") {
  document.body.classList.add("dark-mode");
}

document.getElementById("dark-mode-toggle").addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
  localStorage.setItem("darkMode", document.body.classList.contains("dark-mode"));
});


function formatAmount(amountInINR) {
  const currency = localStorage.getItem("preferredCurrency") || "INR";
  const converted = amountInINR * conversionRates[currency];
  return `${currencySymbols[currency]}${converted.toFixed(2)}`;
}


function updateSummary() {
  const totalIncome = transactions
    .filter(txn => txn.type === "income")
    .reduce((sum, txn) => sum + txn.amount, 0);

  const totalExpense = transactions
    .filter(txn => txn.type === "expense")
    .reduce((sum, txn) => sum + txn.amount, 0);

  const balance = totalIncome - totalExpense;

  document.getElementById("balance").textContent = formatAmount(balance);
  document.getElementById("total-income").textContent = formatAmount(totalIncome);
  document.getElementById("total-expense").textContent = formatAmount(totalExpense);
  document.getElementById("total-transactions").textContent = transactions.length;
}

function getCashFlowData() {
  const currency = localStorage.getItem("preferredCurrency") || "INR";
  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));

  let runningBalance = 0;
  const labels = [];
  const dataPoints = [];

  sorted.forEach(txn => {
    runningBalance += txn.type === "income" ? txn.amount : -txn.amount;
    labels.push(txn.date);
    dataPoints.push(runningBalance * conversionRates[currency]);
  });

  return { labels, dataPoints };
}

function renderChart() {
  const { labels, dataPoints } = getCashFlowData();
  const ctx = document.getElementById("cash-flow-chart");

  if (cashFlowChart) {
    cashFlowChart.destroy();
  }

  cashFlowChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [{
        label: "Balance Over Time",
        data: dataPoints,
        borderColor: "#4caf50",
        backgroundColor: "rgba(76, 175, 80, 0.1)",
        fill: true,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: true }
      }
    }
  });
}


function renderTransactions() {
  const tbody = document.getElementById("transaction-table-body");
  tbody.innerHTML = "";

  const searchTerm = document.getElementById("txn-search").value.toLowerCase();
  const typeFilter = document.getElementById("txn-type-filter").value;

  const filtered = transactions.filter(txn => {
    const matchesType = typeFilter === "all" || txn.type === typeFilter;
    const matchesSearch = txn.desc.toLowerCase().includes(searchTerm);
    return matchesType && matchesSearch;
  });

  filtered.forEach((txn) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${txn.date}</td>
      <td>${txn.desc}</td>
      <td>${txn.category}</td>
      <td>${txn.type === "expense" ? "-" : "+"}${formatAmount(txn.amount)}</td>
      <td><button class="delete-btn" data-id="${txn.id}">🗑️</button></td>
    `;
    tbody.appendChild(row);
  });

  updateSummary();
  renderChart();
}


document.getElementById("txn-search").addEventListener("input", renderTransactions);
document.getElementById("txn-type-filter").addEventListener("change", renderTransactions);


document.getElementById("add-transaction-btn").addEventListener("click", () => {
  document.getElementById("modal-overlay").classList.remove("hidden");
});

document.getElementById("modal-cancel").addEventListener("click", () => {
  document.getElementById("modal-overlay").classList.add("hidden");
});

document.getElementById("txn-form").addEventListener("submit", (e) => {
  e.preventDefault();

  const nextTxn = {
    id: Date.now(),
    desc: document.getElementById("txn-desc").value,
    amount: parseFloat(document.getElementById("txn-amount").value),
    type: document.getElementById("txn-type").value,
    category: document.getElementById("txn-category").value,
    date: document.getElementById("txn-date").value
  };

  transactions.push(nextTxn);
  saveTransactions();
  renderTransactions();

  e.target.reset();
  document.getElementById("modal-overlay").classList.add("hidden");
});


document.getElementById("transaction-table-body").addEventListener("click", (e) => {
  if (e.target.classList.contains("delete-btn")) {
    const idToDelete = Number(e.target.dataset.id);
    transactions = transactions.filter((txn) => txn.id !== idToDelete);
    saveTransactions();
    renderTransactions();
  }
});


function loadSettings() {
  const name = localStorage.getItem("userName") || "Guest";
  const currency = localStorage.getItem("preferredCurrency") || "INR";
  document.getElementById("username-display").textContent = name;

}

document.getElementById("reset-data").addEventListener("click", () => {
  const confirmed = confirm("This will delete all your data. Are you sure?");
  if (confirmed) {
    localStorage.clear();
    transactions = [];
    document.body.classList.remove("dark-mode");
    renderTransactions();
    loadSettings();
  }
});


loadTransactions();
loadSettings();
renderTransactions();