// Carga segura desde almacenamiento local
let users = {};
try {
  const storedUsers = localStorage.getItem('finanzas_users');
  if (storedUsers) {
    users = JSON.parse(storedUsers);
  }
} catch (e) {
  console.warn('Error al leer de localStorage:', e);
}

let currentUser = localStorage.getItem('finanzas_current_user') || null;

// Referencias HTML
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const userEmailDisplay = document.getElementById('user-email-display');

const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const btnLogin = document.getElementById('btn-login');
const btnSignup = document.getElementById('btn-signup');
const btnLogout = document.getElementById('btn-logout');

const balanceEl = document.getElementById('total-balance');
const displayBaseBudgetEl = document.getElementById('display-base-budget');
const incomeEl = document.getElementById('total-income');
const expenseEl = document.getElementById('total-expense');

const budgetForm = document.getElementById('budget-form');
const monthlyBudgetInput = document.getElementById('monthly-budget-input');

const form = document.getElementById('transaction-form');
const list = document.getElementById('transaction-list');

// Mensajes de estado
const messageEl = document.createElement('p');
messageEl.className = 'text-xs text-center font-medium mt-2 hidden';
document.querySelector('#auth-form').appendChild(messageEl);

function showMessage(msg, isError = true) {
  messageEl.innerText = msg;
  messageEl.className = `text-xs text-center font-medium mt-2 ${isError ? 'text-rose-500' : 'text-emerald-600'}`;
  messageEl.classList.remove('hidden');
}

// Registrar usuario
btnSignup.addEventListener('click', (e) => {
  e.preventDefault();
  const username = authEmail.value.trim();
  const password = authPassword.value.trim();

  if (!username || !password) {
    showMessage('Escribe un usuario y contraseña válidos.');
    return;
  }

  if (users[username]) {
    showMessage('El usuario ya existe. Inicia sesión.');
    return;
  }

  users[username] = { password: password, transactions: [], monthlyBudget: 0 };
  try {
    localStorage.setItem('finanzas_users', JSON.stringify(users));
  } catch (err) {
    console.error('Error guardando usuario:', err);
  }

  showMessage('¡Cuenta creada con éxito! Ahora presiona Iniciar Sesión.', false);
});

// Iniciar sesión
btnLogin.addEventListener('click', (e) => {
  e.preventDefault();
  const username = authEmail.value.trim();
  const password = authPassword.value.trim();

  if (!username || !password) {
    showMessage('Ingresa tu usuario y contraseña.');
    return;
  }

  if (!users[username] || users[username].password !== password) {
    showMessage('Usuario o contraseña incorrectos.');
    return;
  }

  currentUser = username;
  try {
    localStorage.setItem('finanzas_current_user', currentUser);
  } catch (err) {
    console.error('Error guardando sesión:', err);
  }

  checkSession();
});

// Cerrar sesión
btnLogout.addEventListener('click', () => {
  currentUser = null;
  localStorage.removeItem('finanzas_current_user');
  checkSession();
});

// Guardar Presupuesto Base / Sueldo
budgetForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const budgetValue = parseFloat(monthlyBudgetInput.value);

  if (isNaN(budgetValue) || budgetValue < 0 || budgetValue > 1000000) {
    alert('Ingresa un presupuesto válido entre 0 y 1,000,000.');
    return;
  }

  users[currentUser].monthlyBudget = budgetValue;
  try {
    localStorage.setItem('finanzas_users', JSON.stringify(users));
  } catch (err) {
    console.error('Error guardando presupuesto:', err);
  }

  updateUI();
});

// Comprobar estado de sesión
function checkSession() {
  if (currentUser && users[currentUser]) {
    authScreen.classList.add('hidden');
    appScreen.classList.remove('hidden');
    userEmailDisplay.innerText = currentUser;
    
    if (users[currentUser].monthlyBudget === undefined) {
      users[currentUser].monthlyBudget = 0;
    }

    monthlyBudgetInput.value = users[currentUser].monthlyBudget || '';
    updateUI();
  } else {
    authScreen.classList.remove('hidden');
    appScreen.classList.add('hidden');
  }
}

// Guardar nueva transacción
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const description = document.getElementById('description').value.trim();
  const amount = parseFloat(document.getElementById('amount').value);
  const type = document.getElementById('type').value;
  const category = document.getElementById('category').value;

  if (!description || isNaN(amount) || amount < 0 || amount > 1000000) {
    alert('Ingresa un monto válido entre 0 y 1,000,000.');
    return;
  }

  const newTransaction = {
    id: Date.now(),
    description,
    amount,
    type,
    category
  };

  users[currentUser].transactions.push(newTransaction);
  try {
    localStorage.setItem('finanzas_users', JSON.stringify(users));
  } catch (err) {
    console.error('Error guardando transacción:', err);
  }

  updateUI();
  form.reset();
});

// Eliminar transacción
window.deleteTransaction = function(id) {
  users[currentUser].transactions = users[currentUser].transactions.filter(t => t.id !== id);
  try {
    localStorage.setItem('finanzas_users', JSON.stringify(users));
  } catch (err) {
    console.error('Error eliminando transacción:', err);
  }
  updateUI();
};

// Actualizar la interfaz
function updateUI() {
  const userTransactions = users[currentUser].transactions || [];
  const monthlyBudget = users[currentUser].monthlyBudget || 0;

  let totalIncomeExtra = 0;
  let totalExpense = 0;

  userTransactions.forEach(t => {
    if (t.type === 'income') totalIncomeExtra += t.amount;
    else totalExpense += t.amount;
  });

  // Balance disponible para gastar = Presupuesto Base + Ingresos Extras - Gastos
  const totalAvailable = (monthlyBudget + totalIncomeExtra) - totalExpense;

  balanceEl.innerText = `Q${totalAvailable.toFixed(2)}`;
  displayBaseBudgetEl.innerText = `Q${monthlyBudget.toFixed(2)}`;
  incomeEl.innerText = `+Q${totalIncomeExtra.toFixed(2)}`;
  expenseEl.innerText = `-Q${totalExpense.toFixed(2)}`;

  // Cambiar color a rojo si sobrepasas tu presupuesto + ingresos
  if (totalAvailable < 0) {
    balanceEl.className = 'text-3xl font-bold mt-1 text-rose-300';
  } else {
    balanceEl.className = 'text-3xl font-bold mt-1 text-white';
  }

  list.innerHTML = '';

  if (userTransactions.length === 0) {
    list.innerHTML = '<li class="text-center text-slate-400 py-4 text-xs">No hay movimientos guardados.</li>';
    return;
  }

  userTransactions.slice().reverse().forEach(t => {
    const li = document.createElement('li');
    const isIncome = t.type === 'income';

    li.className = `flex justify-between items-center p-3 rounded-xl border ${
      isIncome ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
    }`;

    li.innerHTML = `
      <div>
        <p class="font-semibold text-sm text-slate-800">${t.description}</p>
        <span class="text-xs text-slate-500">${t.category}</span>
      </div>
      <div class="text-right">
        <p class="font-bold text-sm ${isIncome ? 'text-emerald-600' : 'text-rose-600'}">
          ${isIncome ? '+' : '-'}Q${t.amount.toFixed(2)}
        </p>
        <button onclick="deleteTransaction(${t.id})" class="text-xs text-rose-500 hover:underline">Eliminar</button>
      </div>
    `;

    list.appendChild(li);
  });
}

// Iniciar app
checkSession();