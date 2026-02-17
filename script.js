document.addEventListener('DOMContentLoaded', () => {
    // 1. CLEAR AND START FROM ZERO (As requested: "LIMPAR TUDO e começar do zero")
    const resetAndSeed = () => {
        localStorage.clear();

        const now = new Date();
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15).toISOString().split('T')[0];
        const today = now.toISOString().split('T')[0];

        const mockTransactions = [
            // Mês Atual
            { id: 1, date: today, description: 'Salário Mensal', category: 'salary', type: 'income', amount: 5500.00 },
            { id: 2, date: today, description: 'Supermercado Mensal', category: 'food', type: 'expense', amount: 850.00 },
            { id: 3, date: today, description: 'Aluguel', category: 'others', type: 'expense', amount: 1800.00 },
            { id: 4, date: today, description: 'Freelance Design', category: 'salary', type: 'income', amount: 1200.00 },
            { id: 5, date: today, description: 'Jantar Fora', category: 'leisure', type: 'expense', amount: 150.00 },
            // Mês Anterior (Para testes de porcentagem)
            { id: 6, date: lastMonth, description: 'Salário Mensal Ant.', category: 'salary', type: 'income', amount: 5000.00 },
            { id: 7, date: lastMonth, description: 'Supermercado Ant.', category: 'food', type: 'expense', amount: 900.00 },
            { id: 8, date: lastMonth, description: 'Aluguel Ant.', category: 'others', type: 'expense', amount: 1800.00 }
        ];

        const mockGoals = [
            { category: 'food', amount: 1000 },
            { category: 'leisure', amount: 400 }
        ];

        localStorage.setItem('transactions', JSON.stringify(mockTransactions));
        localStorage.setItem('goals', JSON.stringify(mockGoals));
        localStorage.setItem('theme', 'dark');
    };

    // Execute clear and seed once to reset the state
    resetAndSeed();

    const loadFromStorage = (key) => {
        try {
            const data = localStorage.getItem(key);
            const parsed = JSON.parse(data);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    };

    let transactions = loadFromStorage('transactions');
    let goals = loadFromStorage('goals');
    let filterState = { search: '', period: 'month' };

    const saveData = () => {
        localStorage.setItem('transactions', JSON.stringify(transactions));
        localStorage.setItem('goals', JSON.stringify(goals));
    };

    const categoryIcons = {
        salary: 'dollar-sign', food: 'shopping-cart', transport: 'car',
        leisure: 'coffee', health: 'heart-pulse', education: 'graduation-cap', others: 'plus-circle'
    };

    const categoryNames = {
        salary: 'Salário', food: 'Alimentação', transport: 'Transporte',
        leisure: 'Lazer', health: 'Saúde', education: 'Educação', others: 'Outros'
    };

    const categoryColors = {
        salary: '#10B981', food: '#EF4444', transport: '#F59E0B',
        leisure: '#4F46E5', health: '#EC4899', education: '#8B5CF6', others: '#6B7280'
    };

    // 2. Theme & Date
    const updateDate = () => {
        const el = document.getElementById('currentDate');
        if (el) el.textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    };
    updateDate();

    const themeToggle = document.getElementById('themeToggle');
    const applyTheme = (theme) => {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            document.getElementById('sunIcon').style.display = 'none';
            document.getElementById('moonIcon').style.display = 'block';
        } else {
            document.documentElement.removeAttribute('data-theme');
            document.getElementById('sunIcon').style.display = 'block';
            document.getElementById('moonIcon').style.display = 'none';
        }
    };
    applyTheme(localStorage.getItem('theme'));

    themeToggle?.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const newTheme = isDark ? 'light' : 'dark';
        localStorage.setItem('theme', newTheme);
        applyTheme(newTheme);
        updateChartThemes();
    });

    // 3. Charts Logic
    let financeChart, categoryChart;
    const initCharts = () => {
        const fCtx = document.getElementById('financeChart')?.getContext('2d');
        if (!fCtx) return;
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const clr = isDark ? '#9CA3AF' : '#6B7280';

        financeChart = new Chart(fCtx, {
            type: 'line',
            data: {
                labels: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'],
                datasets: [
                    { label: 'Receitas', data: [0, 0, 0, 0, 0, 0, 6700], borderColor: '#10B981', backgroundColor: 'rgba(16, 185, 129, 0.1)', fill: true, tension: 0.4 },
                    { label: 'Despesas', data: [0, 0, 0, 0, 0, 0, 2800], borderColor: '#EF4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', fill: true, tension: 0.4 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: clr, font: { family: "'Outfit'" } } } },
                scales: {
                    x: { ticks: { color: clr }, grid: { display: false } },
                    y: { ticks: { color: clr }, grid: { color: isDark ? '#374151' : '#E5E7EB' } }
                }
            }
        });
    };

    const updateChartThemes = () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const clr = isDark ? '#9CA3AF' : '#6B7280';
        if (financeChart) {
            financeChart.options.plugins.legend.labels.color = clr;
            financeChart.options.scales.x.ticks.color = clr;
            financeChart.options.scales.y.ticks.color = clr;
            financeChart.options.scales.y.grid.color = isDark ? '#374151' : '#E5E7EB';
            financeChart.update();
        }
        if (categoryChart) {
            categoryChart.options.plugins.legend.labels.color = clr;
            categoryChart.update();
        }
    };

    const runCategoryChart = (filtered) => {
        const exp = filtered.filter(t => t.type === 'expense');
        const canvas = document.getElementById('categoryChart');
        if (!canvas) return;

        if (exp.length === 0) {
            if (categoryChart) categoryChart.destroy();
            categoryChart = null;
            canvas.style.display = 'none';
            document.getElementById('noDataMessage').style.display = 'block';
            return;
        }

        canvas.style.display = 'block';
        document.getElementById('noDataMessage').style.display = 'none';
        const totals = {};
        exp.forEach(t => totals[t.category] = (totals[t.category] || 0) + Number(t.amount));

        const data = {
            labels: Object.keys(totals).map(k => categoryNames[k]),
            datasets: [{ data: Object.values(totals), backgroundColor: Object.keys(totals).map(k => categoryColors[k]), borderWidth: 0 }]
        };

        if (categoryChart) {
            categoryChart.data = data;
            categoryChart.update();
        } else {
            categoryChart = new Chart(canvas.getContext('2d'), {
                type: 'doughnut',
                data,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: { legend: { position: 'right', labels: { color: document.documentElement.getAttribute('data-theme') === 'dark' ? '#9CA3AF' : '#6B7280' } } }
                }
            });
        }
    };

    // 4. Core Logic
    const calculateTrends = () => {
        const now = new Date();
        const curMonth = now.getMonth();
        const curYear = now.getFullYear();

        const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
        const prevYear = curMonth === 0 ? curYear - 1 : curYear;

        const getTotals = (m, y) => {
            const start = new Date(y, m, 1);
            const end = new Date(y, m + 1, 0, 23, 59, 59);
            const filtered = transactions.filter(t => {
                const d = new Date(t.date + 'T00:00:00');
                return d >= start && d <= end;
            });
            return {
                inc: filtered.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0),
                exp: filtered.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
            };
        };

        const current = getTotals(curMonth, curYear);
        const previous = getTotals(prevMonth, prevYear);

        const calcDiff = (curr, prev) => {
            if (prev === 0) return 0;
            return ((curr - prev) / prev) * 100;
        };

        const updateTrendUI = (selector, value) => {
            const el = document.querySelector(`${selector} .trend`);
            if (!el) return;
            const isUp = value >= 0;
            el.className = `trend ${isUp ? 'up' : 'down'}`;
            el.textContent = `${isUp ? '+' : ''}${value.toFixed(1)}%`;
        };

        updateTrendUI('.card-success', calcDiff(current.inc, previous.inc));
        updateTrendUI('.card-danger', calcDiff(current.exp, previous.exp));
        updateTrendUI('.card-primary', calcDiff(current.inc - current.exp, previous.inc - previous.exp));
    };

    const renderSummary = (filtered) => {
        const inc = filtered.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
        const exp = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
        document.querySelector('.card-success .card-value').textContent = `R$ ${inc.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
        document.querySelector('.card-danger .card-value').textContent = `R$ ${exp.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
        document.querySelector('.card-primary .card-value').textContent = `R$ ${(inc - exp).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

        calculateTrends();
    };

    const renderDashboard = () => {
        let filtered = [...transactions];
        if (filterState.search) filtered = filtered.filter(t => t.description.toLowerCase().includes(filterState.search.toLowerCase()));
        if (filterState.period === 'month') {
            const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
            filtered = filtered.filter(t => new Date(t.date + 'T00:00:00') >= start);
        }

        renderSummary(filtered);
        runCategoryChart(filtered);

        const body = document.getElementById('transactionsBody');
        body.innerHTML = '';
        [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(t => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${new Date(t.date + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                <td><div class="category-badge"><div class="category-icon"><i data-lucide="${categoryIcons[t.category]}"></i></div><span>${t.description}</span></div></td>
                <td>${categoryNames[t.category]}</td>
                <td class="text-right ${t.type === 'income' ? 'text-success' : 'text-danger'}">${t.type === 'income' ? '+' : '-'} R$ ${t.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td class="text-right"><button class="btn-delete" onclick="deleteTransaction(${t.id})"><i data-lucide="trash-2"></i></button></td>
            `;
            body.appendChild(tr);
        });

        const gList = document.getElementById('goalsList');
        gList.innerHTML = '';
        goals.forEach(g => {
            const spent = transactions.filter(t => t.type === 'expense' && t.category === g.category).reduce((s, t) => s + Number(t.amount), 0);
            const progress = Math.min((spent / g.amount) * 100, 100);
            const status = progress >= 90 ? 'danger' : (progress >= 70 ? 'warning' : 'safe');
            const item = document.createElement('div');
            item.className = 'goal-item';
            item.innerHTML = `
                <div class="goal-info"><span>${categoryNames[g.category]}</span><span>R$ ${spent.toFixed(0)} / R$ ${g.amount}</span></div>
                <div class="goal-progress-bg"><div class="goal-progress-fill ${status}" style="width: ${progress}%"></div></div>
            `;
            gList.appendChild(item);
        });
        lucide.createIcons();
    };

    // 5. Events
    document.getElementById('dashboardSearch')?.addEventListener('input', (e) => { filterState.search = e.target.value; renderDashboard(); });
    document.getElementById('dashboardPeriod')?.addEventListener('change', (e) => { filterState.period = e.target.value; renderDashboard(); });

    window.deleteTransaction = (id) => {
        if (confirm('Excluir transação?')) {
            transactions = transactions.filter(t => t.id !== id);
            saveData();
            renderDashboard();
        }
    };

    document.querySelectorAll('.btn-new-transaction').forEach(btn => btn.addEventListener('click', () => {
        document.getElementById('transactionForm').reset();
        document.getElementById('date').value = new Date().toISOString().split('T')[0];
        document.getElementById('transactionModal').classList.add('active');
    }));

    document.getElementById('transactionForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        transactions.push({
            id: Date.now(),
            date: fd.get('date'),
            description: fd.get('description'),
            category: fd.get('category'),
            type: fd.get('type'),
            amount: parseFloat(fd.get('amount'))
        });
        saveData();
        document.getElementById('transactionModal').classList.remove('active');
        renderDashboard();
    });

    document.getElementById('openGoalModal').addEventListener('click', () => document.getElementById('goalModal').classList.add('active'));
    document.getElementById('goalForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const cat = fd.get('category');
        const amt = parseFloat(fd.get('amount'));
        const idx = goals.findIndex(g => g.category === cat);
        if (idx > -1) goals[idx].amount = amt;
        else goals.push({ category: cat, amount: amt });
        saveData();
        document.getElementById('goalModal').classList.remove('active');
        renderDashboard();
    });

    ['closeModal', 'cancelBtn', 'closeGoalModal', 'cancelGoalBtn'].forEach(id => {
        document.getElementById(id)?.addEventListener('click', () => {
            document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
        });
    });

    document.getElementById('exportPDF').addEventListener('click', () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        doc.text('Relatório Financeiro', 15, 20);
        doc.autoTable({
            startY: 30,
            head: [['Descrição', 'Categoria', 'Valor']],
            body: transactions.map(t => [t.description, categoryNames[t.category], `${t.type === 'income' ? '+' : '-'} R$ ${t.amount}`])
        });
        doc.save('financeiro.pdf');
    });

    // 6. Init
    initCharts();
    renderDashboard();
});
