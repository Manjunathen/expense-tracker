const STORAGE_KEY = "expenseTrackerExpenses";

let expenses = [];

let isEditing = false;
let editingId = null;

let expenseForm;
let dateInput;
let descriptionInput;
let categoryInput;
let amountInput;
let submitBtn;
let cancelEditBtn;

let totalAmountEl;
let categorySummaryEl;
let expensesTableBody;
let noDataMessageEl;

let filterCategoryEl;
let filterFromDateEl;
let filterToDateEl;

document.addEventListener("DOMContentLoaded", () => {
    expenseForm = document.getElementById("expenseForm");
    dateInput = document.getElementById("dateInput");
    descriptionInput = document.getElementById("descriptionInput");
    categoryInput = document.getElementById("categoryInput");
    amountInput = document.getElementById("amountInput");
    submitBtn = document.getElementById("submitBtn");
    cancelEditBtn = document.getElementById("cancelEditBtn");

    totalAmountEl = document.getElementById("totalAmount");
    categorySummaryEl = document.getElementById("categorySummary");
    expensesTableBody = document.getElementById("expensesTableBody");
    noDataMessageEl = document.getElementById("noDataMessage");

    filterCategoryEl = document.getElementById("filterCategory");
    filterFromDateEl = document.getElementById("filterFromDate");
    filterToDateEl = document.getElementById("filterToDate");

    expenseForm.addEventListener("submit", handleFormSubmit);
    cancelEditBtn.addEventListener("click", resetFormState);

    filterCategoryEl.addEventListener("change", render);
    filterFromDateEl.addEventListener("change", render);
    filterToDateEl.addEventListener("change", render);

    expensesTableBody.addEventListener("click", handleTableClick);

    loadFromStorage();

    render();
});


function loadFromStorage() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
                expenses = parsed;
            }
        }
    } catch (error) {
        console.error("Error reading from localStorage", error);
        expenses = [];
    }
}


function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch (error) {
        console.error("Error writing to localStorage", error);
    }
}


function handleFormSubmit(event) {
    event.preventDefault();

    const dateValue = dateInput.value.trim();
    const descriptionValue = descriptionInput.value.trim();
    const categoryValue = categoryInput.value;
    const amountValue = parseFloat(amountInput.value);

    if (!dateValue || !descriptionValue || !categoryValue || isNaN(amountValue)) {
        alert("Please fill all fields correctly.");
        return;
    }

    if (amountValue <= 0) {
        alert("Amount should be greater than 0.");
        return;
    }

    if (isEditing && editingId) {
        const index = expenses.findIndex((exp) => exp.id === editingId);
        if (index !== -1) {
            expenses[index].date = dateValue;
            expenses[index].description = descriptionValue;
            expenses[index].category = categoryValue;
            expenses[index].amount = amountValue;
        }
    } else {
        const newExpense = {
            id: generateId(),
            date: dateValue,
            description: descriptionValue,
            category: categoryValue,
            amount: amountValue
        };
        expenses.push(newExpense);
    }

    saveToStorage();
    resetFormState();
    render();
}


function resetFormState() {
    expenseForm.reset();
    isEditing = false;
    editingId = null;
    submitBtn.textContent = "Add Expense";
    cancelEditBtn.classList.add("btn-hidden");
}


function generateId() {
    return `exp_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}


function handleTableClick(event) {
    const target = event.target;

    if (target.matches(".edit-btn")) {
        const id = target.getAttribute("data-id");
        startEdit(id);
    } else if (target.matches(".delete-btn")) {
        const id = target.getAttribute("data-id");
        deleteExpense(id);
    }
}


function startEdit(id) {
    const expense = expenses.find((exp) => exp.id === id);
    if (!expense) return;

    isEditing = true;
    editingId = id;

    dateInput.value = expense.date;
    descriptionInput.value = expense.description;
    categoryInput.value = expense.category;
    amountInput.value = expense.amount;

    submitBtn.textContent = "Update Expense";
    cancelEditBtn.classList.remove("btn-hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}


function deleteExpense(id) {
    const confirmDelete = confirm("Do you really want to delete this expense?");
    if (!confirmDelete) return;

    expenses = expenses.filter((exp) => exp.id !== id);
    saveToStorage();
    render();
}


function getFilteredExpenses() {
    const categoryFilter = filterCategoryEl.value;
    const fromDate = filterFromDateEl.value;
    const toDate = filterToDateEl.value;

    return expenses.filter((exp) => {
        let matches = true;

        if (categoryFilter !== "All" && exp.category !== categoryFilter) {
            matches = false;
        }

        if (fromDate && exp.date < fromDate) {
            matches = false;
        }
        if (toDate && exp.date > toDate) {
            matches = false;
        }

        return matches;
    });
}


function render() {
    const filteredExpenses = getFilteredExpenses();
    renderTable(filteredExpenses);
    renderSummary(filteredExpenses);
}


function renderTable(expList) {
    expensesTableBody.innerHTML = "";

    if (expList.length === 0) {
        noDataMessageEl.style.display = "block";
        return;
    } else {
        noDataMessageEl.style.display = "none";
    }

    expList
        .slice() 
        .sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0))
        .forEach((exp) => {
            const tr = document.createElement("tr");

            const dateTd = document.createElement("td");
            dateTd.textContent = exp.date;

            const descTd = document.createElement("td");
            descTd.textContent = exp.description;

            const catTd = document.createElement("td");
            catTd.textContent = exp.category;

            const amountTd = document.createElement("td");
            amountTd.textContent = formatCurrency(exp.amount);

            const actionsTd = document.createElement("td");
            actionsTd.style.whiteSpace = "nowrap";
            actionsTd.style.display = "flex";
            actionsTd.style.gap = "0.35rem";

            const editBtn = document.createElement("button");
            editBtn.textContent = "Edit";
            editBtn.className = "btn btn-sm btn-secondary edit-btn";
            editBtn.setAttribute("data-id", exp.id);

            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "btn btn-sm btn-danger delete-btn";
            deleteBtn.setAttribute("data-id", exp.id);

            actionsTd.appendChild(editBtn);
            actionsTd.appendChild(deleteBtn);

            tr.appendChild(dateTd);
            tr.appendChild(descTd);
            tr.appendChild(catTd);
            tr.appendChild(amountTd);
            tr.appendChild(actionsTd);

            expensesTableBody.appendChild(tr);
        });
}


function renderSummary(expList) {
    let total = 0;
    const categoryTotals = {
        Food: 0,
        Travel: 0,
        Shopping: 0,
        Bills: 0,
        Others: 0
    };

    expList.forEach((exp) => {
        total += exp.amount;
        if (categoryTotals.hasOwnProperty(exp.category)) {
            categoryTotals[exp.category] += exp.amount;
        }
    });

    totalAmountEl.textContent = formatCurrency(total);

    categorySummaryEl.innerHTML = "";
    const categories = Object.keys(categoryTotals);

    const anyNonZero = categories.some((cat) => categoryTotals[cat] > 0);

    if (!anyNonZero) {
        const li = document.createElement("li");
        li.textContent = "No expenses for selected filters.";
        categorySummaryEl.appendChild(li);
        return;
    }

    categories.forEach((cat) => {
        const amount = categoryTotals[cat];
        if (amount > 0) {
            const li = document.createElement("li");
            const labelSpan = document.createElement("span");
            labelSpan.textContent = cat;

            const valueSpan = document.createElement("span");
            valueSpan.textContent = formatCurrency(amount);

            li.appendChild(labelSpan);
            li.appendChild(valueSpan);
            categorySummaryEl.appendChild(li);
        }
    });
}

function formatCurrency(value) {
    return "₹" + value.toFixed(2);
}
