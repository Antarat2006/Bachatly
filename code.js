document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const expenseForm = document.getElementById('expense-form');
  const amountInput = document.getElementById('amount');
  const categoryInput = document.getElementById('category');
  const dateInput = document.getElementById('date');

  const expensesTableBody = document.querySelector('#expenses-table tbody');
  const totalMonthlyEl = document.getElementById('total-monthly');
  const totalTodayEl = document.getElementById('total-today');

  const filterCategory = document.getElementById('filter-category');
  const filterMonth = document.getElementById('filter-month');
  const clearFiltersBtn = document.getElementById('clear-filters');

  const barChart = document.getElementById('bar-chart');

  const STORAGE_KEY = 'personal_expense_tracker_expenses';
  let expenses = [];

  // Emojis
  const categoryEmojis = {
    "Food": "🍔",
    "Transport": "🚕",
    "Shopping": "🛍️",
    "Bills": "💡",
    "Other": "✨"
  };

  // Helpers
  function formatCurrency(value) {
    return `₹${value.toFixed(2)}`;
  }

  function isSameDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  }

  function isSameMonth(d1, d2) {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth();
  }

  // Storage
  function loadExpenses() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          expenses = parsed.map(e => ({
            amount: Number(e.amount),
            category: e.category,
            date: e.date,
          }));
        }
      } catch {
        expenses = [];
      }
    }
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }

  // Filters
  function applyFilters(arr) {
    return arr.filter(exp => {
      let ok = true;
      if (filterCategory.value && exp.category !== filterCategory.value) ok = false;
      if (filterMonth.value) {
        const expDate = new Date(exp.date);
        const [year, month] = filterMonth.value.split('-');
        if (!(expDate.getFullYear() === Number(year) && expDate.getMonth() + 1 === Number(month))) {
          ok = false;
        }
      }
      return ok;
    });
  }

  // Render Table
  function renderExpenses() {
    expensesTableBody.innerHTML = '';
    const filtered = applyFilters(expenses);

    if (filtered.length === 0) {
      expensesTableBody.innerHTML = `<tr><td colspan="3">No expenses found.</td></tr>`;
      return;
    }

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    for (const exp of filtered) {
      const tr = document.createElement('tr');
      const d = new Date(exp.date);

      tr.innerHTML = `
        <td>${d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</td>
        <td>${categoryEmojis[exp.category] || ''} ${exp.category}</td>
        <td style="font-weight:600; color:#2c5282">${formatCurrency(exp.amount)}</td>
      `;

      expensesTableBody.appendChild(tr);
    }
  }

  // ✅ Update Summary (Daily + Monthly totals)
  function updateSummary() {
    const today = new Date();
    let totalToday = 0;
    let totalMonthly = 0;

    for (const exp of expenses) {
      const d = new Date(exp.date);
      if (isSameDay(d, today)) totalToday += exp.amount;
      if (isSameMonth(d, today)) totalMonthly += exp.amount;
    }

    totalTodayEl.textContent = formatCurrency(totalToday);
    totalMonthlyEl.textContent = formatCurrency(totalMonthly);
  }

  // Chart
  function updateChart() {
    barChart.innerHTML = '';
    const filtered = applyFilters(expenses);

    if (filtered.length === 0) {
      barChart.innerHTML = '<p>No data for chart.</p>';
      return;
    }

    const sums = {};
    for (const exp of filtered) {
      sums[exp.category] = (sums[exp.category] || 0) + exp.amount;
    }

    const maxAmt = Math.max(...Object.values(sums));

    for (const [cat, amt] of Object.entries(sums)) {
      const bar = document.createElement('div');
      bar.classList.add('chart-bar');

      bar.innerHTML = `
        <span>${categoryEmojis[cat] || ''} ${cat}</span>
        <div class="chart-bar-bg">
          <div class="chart-bar-fill" style="width:${(amt / maxAmt) * 100}%"></div>
        </div>
        <span class="chart-amount">${formatCurrency(amt)}</span>
      `;

      barChart.appendChild(bar);
      const resetBtn = document.getElementById('reset-data');
resetBtn.addEventListener('click', () => {
  if (confirm("⚠️ Are you sure you want to delete all expenses?")) {
    localStorage.removeItem(STORAGE_KEY); // clear saved data
    expenses = []; // clear in-memory data
    renderExpenses();
    updateSummary();
    updateChart();
  }
});

    }
  }

  // Events
  clearFiltersBtn.addEventListener('click', () => {
    filterCategory.value = '';
    filterMonth.value = '';
    renderExpenses();
    updateChart();
  });

  filterCategory.addEventListener('change', () => {
    renderExpenses();
    updateChart();
  });

  filterMonth.addEventListener('change', () => {
    renderExpenses();
    updateChart();
  });

  expenseForm.addEventListener('submit', e => {
    e.preventDefault();
    const amount = parseFloat(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    if (!amount || !category || !date) return;

    expenses.push({ amount, category, date });
    saveExpenses();
    expenseForm.reset();

    renderExpenses();
    updateSummary();   // ✅ totals update immediately
    updateChart();
  });

  // Init
  loadExpenses();
  renderExpenses();
  updateSummary();
  updateChart();
});
