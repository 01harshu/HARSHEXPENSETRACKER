http://localhost:3000/api/expenses
(() => {
  const LS_KEY = 'exp-tracker-v1';
  let expenses = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  let editingId = null;

  const tbody = document.querySelector('#expenses-table tbody');
  const totalEl = document.getElementById('total');
  const countEl = document.getElementById('count');
  const breakdownTbody = document.querySelector('#breakdown tbody');

  const form = document.getElementById('expense-form');
  const dateIn = document.getElementById('date');
  const amountIn = document.getElementById('amount');
  const categoryIn = document.getElementById('category');
  const noteIn = document.getElementById('note');
  const addBtn = document.getElementById('add-btn');
  const updateBtn = document.getElementById('update-btn');
  const clearBtn = document.getElementById('clear-btn');
  const exportBtn = document.getElementById('export-csv');
  const seedBtn = document.getElementById('seed-data');

  const fromIn = document.getElementById('from');
  const toIn = document.getElementById('to');
  const filterCat = document.getElementById('filter-cat');
  const applyFilter = document.getElementById('apply-filter');
  const resetFilter = document.getElementById('reset-filter');

  function save() { localStorage.setItem(LS_KEY, JSON.stringify(expenses)); }
  function uid() { return 'id'+Math.random().toString(36).slice(2,9); }

  function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
  function todayOffset(days){ const d = new Date(); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); }

  function getFilter(){
    const f = {};
    if (fromIn.value) f.from = fromIn.value;
    if (toIn.value) f.to = toIn.value;
    if (filterCat.value) f.category = filterCat.value;
    return f;
  }

  function render(filter = {}) {
    let filtered = expenses.slice();

    if (filter.from) filtered = filtered.filter(e => e.date >= filter.from);
    if (filter.to) filtered = filtered.filter(e => e.date <= filter.to);
    if (filter.category) filtered = filtered.filter(e => e.category === filter.category);

    filtered.sort((a,b) => b.date.localeCompare(a.date));
    tbody.innerHTML = '';

    filtered.forEach(e => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${e.date}</td><td>${e.category}</td><td>${escapeHtml(e.note||'')}</td><td>₹${Number(e.amount).toFixed(2)}</td>
        <td class="actions">
          <button onclick="editExpense('${e.id}')">Edit</button>
          <button onclick="deleteExpense('${e.id}')">Delete</button>
        </td>`;
      tbody.appendChild(tr);
    });

    const total = filtered.reduce((s,x) => s + Number(x.amount), 0);
    totalEl.textContent = `₹${total.toFixed(2)}`;
    countEl.textContent = filtered.length;

    const catMap = {};
    filtered.forEach(e => { catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount); });
    breakdownTbody.innerHTML = '';
    const totalForPct = Object.values(catMap).reduce((s,v)=>s+v,0) || 1;
    Object.entries(catMap).sort((a,b)=>b[1]-a[1]).forEach(([cat,amt])=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${cat}</td><td>₹${amt.toFixed(2)}</td><td>${((amt/totalForPct)*100).toFixed(1)}%</td>`;
      breakdownTbody.appendChild(tr);
    });
  }

  window.editExpense = (id) => {
    const e = expenses.find(x => x.id === id);
    if (!e) return;
    editingId = id;
    dateIn.value = e.date;
    amountIn.value = e.amount;
    categoryIn.value = e.category;
    noteIn.value = e.note || '';
    addBtn.style.display = 'none';
    updateBtn.style.display = '';
  };

  window.deleteExpense = (id) => {
    if (!confirm('Delete this expense?')) return;
    expenses = expenses.filter(x => x.id !== id);
    save();
    render(getFilter());
  };

  function clearForm() {
    form.reset();
    editingId = null;
    addBtn.style.display = '';
    updateBtn.style.display = 'none';
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = dateIn.value || (new Date()).toISOString().slice(0,10);
    const amt = parseFloat(amountIn.value);
    if (!amt || amt <= 0) { alert('Enter valid amount'); return; }
    const cat = categoryIn.value;
    const note = noteIn.value;

    const expense = { id: uid(), date: d, amount: amt, category: cat, note };
    expenses.push(expense);
    save();
    clearForm();
    render(getFilter());
  });

  updateBtn.addEventListener('click', () => {
    if (!editingId) return;
    const e = expenses.find(x => x.id === editingId);
    if (!e) return;
    e.date = dateIn.value;
    e.amount = parseFloat(amountIn.value);
    e.category = categoryIn.value;
    e.note = noteIn.value;
    save();
    clearForm();
    render(getFilter());
  });

  clearBtn.addEventListener('click', () => {
    if (!confirm('Clear ALL expenses? This cannot be undone.')) return;
    expenses = [];
    save();
    render();
  });

  applyFilter.addEventListener('click', () => render(getFilter()));
  resetFilter.addEventListener('click', () => { fromIn.value=''; toIn.value=''; filterCat.value=''; render(); });

  exportBtn.addEventListener('click', () => {
    const f = getFilter();
    let filtered = expenses.slice();
    if (f.from) filtered = filtered.filter(e=>e.date>=f.from);
    if (f.to) filtered = filtered.filter(e=>e.date<=f.to);
    if (f.category) filtered = filtered.filter(e=>e.category===f.category);
    if (!filtered.length) { alert('No data to export'); return; }

    const csvRows = [['id','date','category','note','amount']];
    filtered.forEach(r => csvRows.push([r.id,r.date,r.category, (r.note||'').replace(/"/g,'""'), Number(r.amount).toFixed(2)]));
    const csv = csvRows.map(r => r.map(c => `${String(c)}`).join(',')).join('\n');
    const blob = new Blob([csv], {type:'text/csv'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `expenses_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 100);
  });

  seedBtn.addEventListener('click', () => {
    const demo = [
      {id:uid(), date:todayOffset(-1), amount:120, category:'Food', note:'Breakfast'},
      {id:uid(), date:todayOffset(-2), amount:60, category:'Transport', note:'Auto' },
      {id:uid(), date:todayOffset(-5), amount:420, category:'Groceries', note:'Weekly' },
      {id:uid(), date:todayOffset(-10), amount:1500, category:'Utilities', note:'Electricity' },
      {id:uid(), date:todayOffset(0), amount:250, category:'Entertainment', note:'Movie' },
    ];
    expenses = expenses.concat(demo);
    save();
    render(getFilter());
  });

  function init(){
    if (!dateIn.value) dateIn.value = (new Date()).toISOString().slice(0,10);
    render();
  }

  init();
})();
