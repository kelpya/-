class SubscriptionManager {
    constructor() {
        this.subscriptions = [];
        this.charts = {};
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.loadSubscriptions();
        this.updateStats();
        this.initCharts();
        this.renderSubscriptions();
    }

    bindEvents() {
        // Form toggle
        document.getElementById('toggleFormBtn').addEventListener('click', () => {
            this.toggleForm();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.hideForm();
        });

        // Add subscription form
        document.getElementById('subscriptionForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addSubscription();
        });

        // Edit modal events
        document.getElementById('closeEditModal').addEventListener('click', () => {
            this.hideEditModal();
        });

        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateSubscription();
        });

        // Close modal on backdrop click
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                this.hideEditModal();
            }
        });
    }

    toggleForm() {
        const form = document.getElementById('subscriptionForm');
        const btn = document.getElementById('toggleFormBtn');
        
        if (form.classList.contains('hidden')) {
            form.classList.remove('hidden');
            btn.innerHTML = '<i class="fas fa-times mr-2"></i>キャンセル';
        } else {
            this.hideForm();
        }
    }

    hideForm() {
        const form = document.getElementById('subscriptionForm');
        const btn = document.getElementById('toggleFormBtn');
        
        form.classList.add('hidden');
        btn.innerHTML = '<i class="fas fa-plus mr-2"></i>追加';
        this.resetForm();
    }

    resetForm() {
        document.getElementById('subscriptionForm').reset();
    }

    async loadSubscriptions() {
        try {
            const response = await fetch('tables/subscriptions');
            if (response.ok) {
                const data = await response.json();
                this.subscriptions = data.data || [];
            } else {
                console.log('テーブルが存在しないか、データがありません');
                this.subscriptions = [];
            }
        } catch (error) {
            console.error('データの読み込みに失敗しました:', error);
            this.subscriptions = [];
        }
    }

    async addSubscription() {
        const formData = this.getFormData();
        
        try {
            const response = await fetch('tables/subscriptions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const newSubscription = await response.json();
                this.subscriptions.push(newSubscription);
                this.hideForm();
                this.updateStats();
                this.renderSubscriptions();
                this.updateCharts();
                this.showToast('サブスクリプションを追加しました', 'success');
            } else {
                throw new Error('追加に失敗しました');
            }
        } catch (error) {
            console.error('エラー:', error);
            this.showToast('追加に失敗しました', 'error');
        }
    }

    async updateSubscription() {
        const id = document.getElementById('editId').value;
        const formData = this.getEditFormData();
        
        try {
            const response = await fetch(`tables/subscriptions/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const updatedSubscription = await response.json();
                const index = this.subscriptions.findIndex(sub => sub.id === id);
                if (index !== -1) {
                    this.subscriptions[index] = updatedSubscription;
                }
                this.hideEditModal();
                this.updateStats();
                this.renderSubscriptions();
                this.updateCharts();
                this.showToast('サブスクリプションを更新しました', 'success');
            } else {
                throw new Error('更新に失敗しました');
            }
        } catch (error) {
            console.error('エラー:', error);
            this.showToast('更新に失敗しました', 'error');
        }
    }

    async deleteSubscription(id) {
        if (!confirm('このサブスクリプションを削除しますか？')) {
            return;
        }

        try {
            const response = await fetch(`tables/subscriptions/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.subscriptions = this.subscriptions.filter(sub => sub.id !== id);
                this.updateStats();
                this.renderSubscriptions();
                this.updateCharts();
                this.showToast('サブスクリプションを削除しました', 'success');
            } else {
                throw new Error('削除に失敗しました');
            }
        } catch (error) {
            console.error('エラー:', error);
            this.showToast('削除に失敗しました', 'error');
        }
    }

    async toggleSubscriptionStatus(id) {
        const subscription = this.subscriptions.find(sub => sub.id === id);
        if (!subscription) return;

        const updatedData = {
            ...subscription,
            is_active: !subscription.is_active
        };

        try {
            const response = await fetch(`tables/subscriptions/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updatedData)
            });

            if (response.ok) {
                const updatedSubscription = await response.json();
                const index = this.subscriptions.findIndex(sub => sub.id === id);
                if (index !== -1) {
                    this.subscriptions[index] = updatedSubscription;
                }
                this.updateStats();
                this.renderSubscriptions();
                this.updateCharts();
                this.showToast(
                    updatedSubscription.is_active ? 'サブスクリプションを有効にしました' : 'サブスクリプションを無効にしました',
                    'success'
                );
            } else {
                throw new Error('状態の変更に失敗しました');
            }
        } catch (error) {
            console.error('エラー:', error);
            this.showToast('状態の変更に失敗しました', 'error');
        }
    }

    getFormData() {
        return {
            service_name: document.getElementById('serviceName').value,
            category: document.getElementById('category').value,
            price: parseFloat(document.getElementById('price').value),
            billing_cycle: document.getElementById('billingCycle').value,
            next_billing_date: document.getElementById('nextBillingDate').value + 'T00:00:00.000Z',
            is_active: true,
            description: document.getElementById('description').value || ''
        };
    }

    getEditFormData() {
        return {
            service_name: document.getElementById('editServiceName').value,
            category: document.getElementById('editCategory').value,
            price: parseFloat(document.getElementById('editPrice').value),
            billing_cycle: document.getElementById('editBillingCycle').value,
            next_billing_date: document.getElementById('editNextBillingDate').value + 'T00:00:00.000Z',
            is_active: true,
            description: document.getElementById('editDescription').value || ''
        };
    }

    updateStats() {
        const activeSubscriptions = this.subscriptions.filter(sub => sub.is_active);
        
        // 月次支出計算
        const monthlyTotal = activeSubscriptions.reduce((total, sub) => {
            if (sub.billing_cycle === '月額') {
                return total + sub.price;
            } else if (sub.billing_cycle === '年額') {
                return total + (sub.price / 12);
            }
            return total;
        }, 0);

        // 年次支出計算
        const yearlyTotal = activeSubscriptions.reduce((total, sub) => {
            if (sub.billing_cycle === '年額') {
                return total + sub.price;
            } else if (sub.billing_cycle === '月額') {
                return total + (sub.price * 12);
            }
            return total;
        }, 0);

        // 表示更新
        document.getElementById('monthlyTotal').textContent = `¥${this.formatNumber(monthlyTotal)}`;
        document.getElementById('monthlyExpense').textContent = `¥${this.formatNumber(monthlyTotal)}`;
        document.getElementById('yearlyExpense').textContent = `¥${this.formatNumber(yearlyTotal)}`;
        document.getElementById('activeServices').textContent = activeSubscriptions.length;
    }

    renderSubscriptions() {
        const tbody = document.getElementById('subscriptionsList');
        tbody.innerHTML = '';

        if (this.subscriptions.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="px-6 py-8 text-center text-gray-500">
                        <i class="fas fa-inbox text-4xl mb-2"></i>
                        <p>サブスクリプションが登録されていません</p>
                    </td>
                </tr>
            `;
            return;
        }

        this.subscriptions.forEach(subscription => {
            const row = document.createElement('tr');
            row.className = subscription.is_active ? '' : 'opacity-50';
            
            const nextBillingDate = new Date(subscription.next_billing_date);
            const formattedDate = nextBillingDate.toLocaleDateString('ja-JP');
            
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div>
                            <div class="text-sm font-medium text-gray-900">${subscription.service_name}</div>
                            ${subscription.description ? `<div class="text-sm text-gray-500">${subscription.description}</div>` : ''}
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${this.getCategoryColor(subscription.category)}">
                        ${subscription.category}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">¥${this.formatNumber(subscription.price)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${subscription.billing_cycle}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${formattedDate}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <button onclick="subscriptionManager.toggleSubscriptionStatus('${subscription.id}')" 
                            class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${subscription.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}">
                        ${subscription.is_active ? '有効' : '無効'}
                    </button>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="subscriptionManager.showEditModal('${subscription.id}')" 
                            class="text-blue-600 hover:text-blue-900 mr-3">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="subscriptionManager.deleteSubscription('${subscription.id}')" 
                            class="text-red-600 hover:text-red-900">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            tbody.appendChild(row);
        });
    }

    showEditModal(id) {
        const subscription = this.subscriptions.find(sub => sub.id === id);
        if (!subscription) return;

        document.getElementById('editId').value = subscription.id;
        document.getElementById('editServiceName').value = subscription.service_name;
        document.getElementById('editCategory').value = subscription.category;
        document.getElementById('editPrice').value = subscription.price;
        document.getElementById('editBillingCycle').value = subscription.billing_cycle;
        
        const date = new Date(subscription.next_billing_date);
        document.getElementById('editNextBillingDate').value = date.toISOString().split('T')[0];
        document.getElementById('editDescription').value = subscription.description || '';

        document.getElementById('editModal').classList.remove('hidden');
    }

    hideEditModal() {
        document.getElementById('editModal').classList.add('hidden');
    }

    getCategoryColor(category) {
        const colors = {
            'エンターテイメント': 'bg-purple-100 text-purple-800',
            '仕事・生産性': 'bg-blue-100 text-blue-800',
            'ストレージ': 'bg-green-100 text-green-800',
            '開発ツール': 'bg-yellow-100 text-yellow-800',
            'その他': 'bg-gray-100 text-gray-800'
        };
        return colors[category] || 'bg-gray-100 text-gray-800';
    }

    formatNumber(num) {
        return Math.round(num).toLocaleString('ja-JP');
    }

    initCharts() {
        this.initCategoryChart();
        this.initMonthlyChart();
    }

    initCategoryChart() {
        const ctx = document.getElementById('categoryChart');
        
        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [
                        '#8B5CF6',
                        '#3B82F6',
                        '#10B981',
                        '#F59E0B',
                        '#6B7280'
                    ]
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });

        this.updateCharts();
    }

    initMonthlyChart() {
        const ctx = document.getElementById('monthlyChart');
        
        this.charts.monthly = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
                datasets: [{
                    label: '月次支出 (¥)',
                    data: [],
                    borderColor: '#3B82F6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return '¥' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });

        this.updateCharts();
    }

    updateCharts() {
        this.updateCategoryChart();
        this.updateMonthlyChart();
    }

    updateCategoryChart() {
        const activeSubscriptions = this.subscriptions.filter(sub => sub.is_active);
        const categoryData = {};

        activeSubscriptions.forEach(sub => {
            const monthlyAmount = sub.billing_cycle === '月額' ? sub.price : sub.price / 12;
            categoryData[sub.category] = (categoryData[sub.category] || 0) + monthlyAmount;
        });

        const labels = Object.keys(categoryData);
        const data = Object.values(categoryData);

        this.charts.category.data.labels = labels;
        this.charts.category.data.datasets[0].data = data;
        this.charts.category.update();
    }

    updateMonthlyChart() {
        const activeSubscriptions = this.subscriptions.filter(sub => sub.is_active);
        const monthlyTotal = activeSubscriptions.reduce((total, sub) => {
            if (sub.billing_cycle === '月額') {
                return total + sub.price;
            } else if (sub.billing_cycle === '年額') {
                return total + (sub.price / 12);
            }
            return total;
        }, 0);

        // 12ヶ月同じ金額で表示（実際の実装では月ごとの変動を考慮）
        const monthlyData = new Array(12).fill(monthlyTotal);

        this.charts.monthly.data.datasets[0].data = monthlyData;
        this.charts.monthly.update();
    }

    showToast(message, type = 'info') {
        // 簡単なトースト通知の実装
        const toast = document.createElement('div');
        toast.className = `fixed top-4 right-4 px-6 py-3 rounded-lg text-white z-50 ${
            type === 'success' ? 'bg-green-500' : 
            type === 'error' ? 'bg-red-500' : 'bg-blue-500'
        }`;
        toast.textContent = message;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
}

// アプリケーション初期化
let subscriptionManager;
document.addEventListener('DOMContentLoaded', () => {
    subscriptionManager = new SubscriptionManager();
});