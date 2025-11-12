// Main application logic

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    Storage.initialize();
    App.init();
});

const App = {
    currentBarId: null,
    currentGroupId: null,
    currentQuantities: {},
    currentRates: {},
    currentQuantityExprs: {},
    currentCompanyName: 'Irusappan Enterprises',

    init() {
        this.setupNavigation();
        this.setupBilling();
        this.setupRates();
        this.setupHistory();
        this.setupReports();
        this.setupModal();
        this.updateDateTime();
        setInterval(() => this.updateDateTime(), 1000);
    },

    // Navigation
    setupNavigation() {
        const tabs = document.querySelectorAll('.nav-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                const section = e.target.dataset.section;
                this.showSection(section);
            });
        });
    },

    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));

        // Show selected section
        document.getElementById(sectionName).classList.add('active');
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Load section-specific data
        if (sectionName === 'billing') {
            this.loadBillingData();
        } else if (sectionName === 'rates') {
            this.loadRatesData();
        } else if (sectionName === 'history') {
            this.loadHistoryData();
        } else if (sectionName === 'reports') {
            this.loadReportsData();
        }
    },

    // Billing Section
    setupBilling() {
        this.populateGroups();
        this.loadItemsGrid();
        
        document.getElementById('groupSelect').addEventListener('change', (e) => {
            this.currentGroupId = e.target.value;
            this.populateBars(this.currentGroupId);
            this.loadItemRates();
        });

        document.getElementById('barSelect').addEventListener('change', (e) => {
            this.currentBarId = e.target.value;
            this.loadItemRates();
        });

        const companySelect = document.getElementById('companySelect');
        if (companySelect) {
            const saved = Storage.get('companyName');
            if (saved) {
                this.currentCompanyName = saved;
                companySelect.value = saved;
            }
            companySelect.addEventListener('change', (e) => {
                this.currentCompanyName = e.target.value;
                Storage.save('companyName', this.currentCompanyName);
                this.updateAppTitle();
            });
        }
        this.updateAppTitle();

        document.getElementById('saveTransaction').addEventListener('click', () => {
            this.saveTransaction();
        });

        document.getElementById('clearForm').addEventListener('click', () => {
            this.clearBillingForm();
        });
    },

    loadBillingData() {
        // Refresh billing form when section is shown
        if (this.currentBarId) {
            this.loadItemRates();
        }
    },

    populateGroups() {
        const select = document.getElementById('groupSelect');
        const groups = getAllGroups();
        select.innerHTML = '<option value="">Select Group</option>';
        groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = group.name;
            select.appendChild(option);
        });
    },

    populateBars(groupId) {
        const select = document.getElementById('barSelect');
        select.innerHTML = '<option value="">Select Bar</option>';
        
        if (!groupId) return;
        
        const bars = getBarsByGroupId(parseInt(groupId));
        bars.forEach(bar => {
            const option = document.createElement('option');
            option.value = bar.id;
            option.textContent = `${bar.name} (${bar.location})`;
            select.appendChild(option);
        });
    },

    loadItemsGrid() {
        const grid = document.getElementById('itemsGrid');
        const items = getAllItems();
        
        grid.innerHTML = '';
        items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'item-card';
            card.innerHTML = `
                <div style="position:relative;">
                    <img id="img_${item.id}" src="${item.imageUrl}" alt="${item.name}" class="item-image" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'200\' height=\'200\'%3E%3Crect fill=\'%23ddd\' width=\'200\' height=\'200\'/%3E%3Ctext fill=\'%23999\' x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\'%3E${item.name}%3C/text%3E%3C/svg%3E'">
                    <button type="button" class="btn btn-secondary btn-small" id="editImg_${item.id}" style="position:absolute; right:6px; bottom:6px;">Edit</button>
                </div>
                <div class="item-name">${item.name}</div>
                <div class="item-rate">
                    <div class="rate-label">Rate (<span id="rateSource_${item.id}">-</span>)</div>
                    <div class="rate-input-wrapper">
                        <span class="rate-badge" id="rateBadge_${item.id}"></span>
                        <input type="number" step="0.01" min="0" 
                               class="rate-input" 
                               id="rate_${item.id}" 
                               data-item-id="${item.id}"
                               placeholder="0.00">
                    </div>
                </div>
                <input type="text" 
                       class="quantity-input" 
                       id="qty_${item.id}" 
                       data-item-id="${item.id}"
                       placeholder="Quantity"
                       value="0">
                <div class="quantity-calc" id="calc_${item.id}" style="font-size:12px;color:#666;margin-top:4px;"></div>
                <div class="item-subtotal" id="subtotal_${item.id}">₹0.00</div>
            `;
            grid.appendChild(card);
        });

        // Add event listeners
        items.forEach(item => {
            const qtyInput = document.getElementById(`qty_${item.id}`);
            const rateInput = document.getElementById(`rate_${item.id}`);
            const imgEl = document.getElementById(`img_${item.id}`);
            const overrideMap = Storage.get('itemImageOverrides', {});
            if (overrideMap && overrideMap[item.id]) {
                imgEl.src = overrideMap[item.id];
            }
            const editBtn = document.getElementById(`editImg_${item.id}`);
            editBtn.addEventListener('click', () => this.editItemImage(item.id));
            
            qtyInput.addEventListener('input', () => this.updateSubtotal(item.id));
            qtyInput.addEventListener('blur', () => {
                this.updateSubtotal(item.id);
            });
            rateInput.addEventListener('input', () => {
                this.updateSubtotal(item.id);
                this.saveRateTemporary(item.id);
            });
        });
    },

    editItemImage(itemId) {
        const overrides = Storage.get('itemImageOverrides', {});
        const current = overrides[itemId] || '';
        const url = prompt('Enter image URL for this item (leave empty to reset):', current);
        if (url === null) return; // cancelled
        if (url.trim() === '') {
            // reset
            delete overrides[itemId];
            Storage.save('itemImageOverrides', overrides);
            const item = getItemById(itemId);
            const imgEl = document.getElementById(`img_${itemId}`);
            if (imgEl && item) imgEl.src = item.imageUrl;
            return;
        }
        // basic validation
        try {
            const u = new URL(url.trim());
            if (!/^https?:$/.test(u.protocol)) throw new Error('Invalid protocol');
        } catch (e) {
            alert('Please enter a valid http/https URL');
            return;
        }
        overrides[itemId] = url.trim();
        Storage.save('itemImageOverrides', overrides);
        const imgEl = document.getElementById(`img_${itemId}`);
        if (imgEl) imgEl.src = url.trim();
    },

    loadItemRates() {
        if (!this.currentBarId) {
            // Clear rates
            getAllItems().forEach(item => {
                document.getElementById(`rate_${item.id}`).value = '';
                document.getElementById(`subtotal_${item.id}`).textContent = '₹0.00';
                document.getElementById(`rateSource_${item.id}`).textContent = '-';
                document.getElementById(`rateBadge_${item.id}`).textContent = '';
                document.getElementById(`rateBadge_${item.id}`).className = 'rate-badge';
            });
            return;
        }

        getAllItems().forEach(item => {
            const rateInfo = Rates.getEffectiveRate(parseInt(this.currentBarId), item.id);
            document.getElementById(`rate_${item.id}`).value = rateInfo.rate || '';
            document.getElementById(`rateSource_${item.id}`).textContent = rateInfo.source === 'group' ? 'Group' : rateInfo.source === 'bar' ? 'Bar' : '-';
            
            const badge = document.getElementById(`rateBadge_${item.id}`);
            if (rateInfo.source === 'group') {
                badge.textContent = 'G';
                badge.className = 'rate-badge group';
            } else if (rateInfo.source === 'bar') {
                badge.textContent = 'B';
                badge.className = 'rate-badge bar';
            } else {
                badge.textContent = '';
                badge.className = 'rate-badge';
            }
            
            this.currentRates[item.id] = rateInfo.rate;
            this.updateSubtotal(item.id);
        });
    },

    updateSubtotal(itemId) {
        const qtyRaw = document.getElementById(`qty_${itemId}`).value;
        const rate = parseFloat(document.getElementById(`rate_${itemId}`).value) || 0;
        const subtotal = Calculator.calculateSubtotal(itemId, qtyRaw, rate);
        document.getElementById(`subtotal_${itemId}`).textContent = Calculator.formatCurrency(subtotal);
        
        const evaluatedQty = Calculator.evaluateExpression(qtyRaw);
        this.currentQuantities[itemId] = evaluatedQty;
        this.currentQuantityExprs[itemId] = qtyRaw;
        // Show expression display if it contains operators or differs from evaluated
        const hasOp = /[+\-*/]/.test(qtyRaw);
        const calcEl = document.getElementById(`calc_${itemId}`);
        if (calcEl) {
            if (qtyRaw && (hasOp)) {
                calcEl.textContent = `${qtyRaw} = ${evaluatedQty}`;
            } else {
                calcEl.textContent = '';
            }
        }
        if (rate) {
            this.currentRates[itemId] = rate;
        }
        
        this.updateGrandTotal();
    },

    updateGrandTotal() {
        let total = 0;
        getAllItems().forEach(item => {
            const qty = this.currentQuantities[item.id] || 0;
            const rate = this.currentRates[item.id] || 0;
            total += Calculator.calculateSubtotal(item.id, qty, rate);
        });
        document.getElementById('grandTotal').textContent = Calculator.formatCurrency(total);
    },

    saveRateTemporary(itemId) {
        // This is just for display, actual rate saving happens in rates section
        const rate = parseFloat(document.getElementById(`rate_${itemId}`).value) || 0;
        if (rate && this.currentBarId) {
            const rateInfo = Rates.getEffectiveRate(parseInt(this.currentBarId), itemId);
            if (rate !== rateInfo.rate) {
                // Rate changed, update temporary
                this.currentRates[itemId] = rate;
            }
        }
    },

    saveTransaction() {
        if (!this.currentBarId) {
            alert('Please select a bar');
            return;
        }

        const items = [];
        let hasItems = false;
        
        getAllItems().forEach(item => {
            const qty = this.currentQuantities[item.id] || 0;
            if (qty > 0) {
                hasItems = true;
                const rateInfo = Rates.getEffectiveRate(parseInt(this.currentBarId), item.id);
                const rate = this.currentRates[item.id] || rateInfo.rate || 0;
                items.push({
                    itemId: item.id,
                    itemName: item.name,
                    quantity: qty,
                    quantityExpr: this.currentQuantityExprs[item.id] || String(qty),
                    rate: rate,
                    rateSource: rateInfo.source
                });
            }
        });

        if (!hasItems) {
            alert('Please enter at least one item quantity');
            return;
        }

        const total = Calculator.calculateTotal(items);
        const transaction = Transactions.saveTransaction(parseInt(this.currentBarId), items, total, this.currentCompanyName);
        
        alert('Transaction saved successfully!');
        this.clearBillingForm();
    },

    clearBillingForm() {
        getAllItems().forEach(item => {
            document.getElementById(`qty_${item.id}`).value = '0';
            this.currentQuantities[item.id] = 0;
            this.currentQuantityExprs[item.id] = '0';
            const calcEl = document.getElementById(`calc_${item.id}`);
            if (calcEl) calcEl.textContent = '';
        });
        this.updateGrandTotal();
    },

    // Rates Section
    setupRates() {
        const rateTabs = document.querySelectorAll('.rate-tab');
        rateTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabType = e.target.dataset.rateTab;
                document.querySelectorAll('.rate-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.rate-content').forEach(c => c.classList.remove('active'));
                e.target.classList.add('active');
                document.getElementById(`${tabType}Rates`).classList.add('active');
                
                if (tabType === 'bar') {
                    this.loadBarRatesSelector();
                }
            });
        });
    },

    loadRatesData() {
        this.loadGroupRates();
        this.loadBarRatesSelector();
    },

    loadGroupRates() {
        const container = document.getElementById('groupRatesTable');
        const groups = getAllGroups();
        const items = getAllItems();
        
        let html = '<table class="rates-table"><thead><tr><th>Item</th>';
        groups.forEach(group => {
            html += `<th>${group.name}</th>`;
        });
        html += '</tr></thead><tbody>';

        items.forEach(item => {
            html += `<tr><td><strong>${item.name}</strong></td>`;
            groups.forEach(group => {
                const rate = Rates.getGroupRate(group.id, item.id);
                html += `<td>
                    <input type="number" step="0.01" min="0" 
                           value="${rate}" 
                           data-group-id="${group.id}" 
                           data-item-id="${item.id}"
                           class="group-rate-input">
                </td>`;
            });
            html += '</tr>';
        });

        html += '</tbody></table>';
        html += '<div style="margin-top: 20px; text-align: center;"><button id="saveGroupRates" class="btn btn-primary">Save All Group Rates</button></div>';
        container.innerHTML = html;

        document.getElementById('saveGroupRates').addEventListener('click', () => {
            this.saveAllGroupRates();
        });
    },

    saveAllGroupRates() {
        const inputs = document.querySelectorAll('.group-rate-input');
        const groups = getAllGroups();
        const items = getAllItems();

        groups.forEach(group => {
            const rates = {};
            items.forEach(item => {
                const input = document.querySelector(`[data-group-id="${group.id}"][data-item-id="${item.id}"]`);
                if (input && input.value) {
                    rates[item.id] = input.value;
                }
            });
            if (Object.keys(rates).length > 0) {
                Rates.setGroupRates(group.id, rates);
            }
        });

        alert('Group rates saved successfully!');
    },

    loadBarRatesSelector() {
        const select = document.getElementById('barRateSelect');
        const bars = getAllBars();
        
        select.innerHTML = '<option value="">Select Bar</option>';
        bars.forEach(bar => {
            const option = document.createElement('option');
            option.value = bar.id;
            option.textContent = `${bar.name} (${bar.location}) - ${bar.groupName}`;
            select.appendChild(option);
        });

        select.addEventListener('change', (e) => {
            if (e.target.value) {
                this.loadBarRates(parseInt(e.target.value));
            } else {
                document.getElementById('barRatesTable').innerHTML = '';
            }
        });
    },

    loadBarRates(barId) {
        const container = document.getElementById('barRatesTable');
        const items = getAllItems();
        const bar = getBarById(barId);
        
        let html = `<h3 style="margin-bottom: 15px;">${bar.name} (${bar.location})</h3>`;
        html += '<p style="color: #666; margin-bottom: 20px;">Individual rates override group rates. Leave blank to use group rate.</p>';
        html += '<table class="rates-table"><thead><tr><th>Item</th><th>Rate</th><th>Action</th></tr></thead><tbody>';

        items.forEach(item => {
            const barRate = Rates.getBarRate(barId, item.id);
            const groupRate = Rates.getGroupRate(bar.groupId, item.id);
            const currentRate = barRate !== null ? barRate : groupRate;
            
            html += `<tr>
                <td><strong>${item.name}</strong></td>
                <td>
                    <input type="number" step="0.01" min="0" 
                           value="${barRate !== null ? barRate : ''}" 
                           data-bar-id="${barId}" 
                           data-item-id="${item.id}"
                           class="bar-rate-input"
                           placeholder="Group: ${groupRate || 0}">
                </td>
                <td>
                    ${barRate !== null ? `<button class="rate-save-btn remove-bar-rate" data-bar-id="${barId}" data-item-id="${item.id}">Remove</button>` : ''}
                </td>
            </tr>`;
        });

        html += '</tbody></table>';
        html += `<div style="margin-top: 20px; text-align: center;">
            <button id="saveBarRates_${barId}" class="btn btn-primary">Save Rates</button>
        </div>`;
        container.innerHTML = html;

        document.getElementById(`saveBarRates_${barId}`).addEventListener('click', () => {
            this.saveBarRates(barId);
        });

        document.querySelectorAll('.remove-bar-rate').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const barId = parseInt(e.target.dataset.barId);
                const itemId = parseInt(e.target.dataset.itemId);
                Rates.removeBarRate(barId, itemId);
                this.loadBarRates(barId);
            });
        });
    },

    saveBarRates(barId) {
        const inputs = document.querySelectorAll(`[data-bar-id="${barId}"].bar-rate-input`);
        const rates = {};
        
        inputs.forEach(input => {
            const itemId = parseInt(input.dataset.itemId);
            if (input.value && input.value !== '') {
                rates[itemId] = input.value;
            }
        });

        if (Object.keys(rates).length > 0) {
            Rates.setBarRates(barId, rates);
        }

        alert('Bar rates saved successfully!');
        this.loadBarRates(barId);
    },

    // History Section
    setupHistory() {
        this.populateHistoryFilters();
        
        document.getElementById('applyFilters').addEventListener('click', () => {
            this.applyHistoryFilters();
        });

        document.getElementById('clearFilters').addEventListener('click', () => {
            this.clearHistoryFilters();
        });

        const deleteBtn = document.getElementById('deleteSelected');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                this.deleteSelectedTransactions();
            });
        }
    },

    populateHistoryFilters() {
        const barSelect = document.getElementById('filterBar');
        const groupSelect = document.getElementById('filterGroup');
        
        const bars = getAllBars();
        const groups = getAllGroups();
        
        bars.forEach(bar => {
            const option = document.createElement('option');
            option.value = bar.id;
            option.textContent = `${bar.name} (${bar.location})`;
            barSelect.appendChild(option);
        });

        groups.forEach(group => {
            const option = document.createElement('option');
            option.value = group.id;
            option.textContent = group.name;
            groupSelect.appendChild(option);
        });
    },

    loadHistoryData() {
        this.applyHistoryFilters();
    },

    applyHistoryFilters() {
        let transactions = Transactions.getAllTransactions();

        const dateFrom = document.getElementById('filterDateFrom').value;
        const dateTo = document.getElementById('filterDateTo').value;
        const barId = document.getElementById('filterBar').value;
        const groupId = document.getElementById('filterGroup').value;
        const month = document.getElementById('filterMonth').value;

        if (dateFrom && dateTo) {
            transactions = Transactions.getTransactionsByDateRange(dateFrom, dateTo);
        }

        if (barId) {
            transactions = transactions.filter(t => t.barId === parseInt(barId));
        }

        if (groupId) {
            transactions = transactions.filter(t => t.groupId === parseInt(groupId));
        }

        if (month) {
            const [year, monthNum] = month.split('-');
            transactions = Transactions.getTransactionsByMonth(parseInt(monthNum), parseInt(year));
        }

        this.displayTransactions(transactions);
    },

    clearHistoryFilters() {
        document.getElementById('filterDateFrom').value = '';
        document.getElementById('filterDateTo').value = '';
        document.getElementById('filterBar').value = '';
        document.getElementById('filterGroup').value = '';
        document.getElementById('filterMonth').value = '';
        this.applyHistoryFilters();
    },

    deleteSelectedTransactions() {
        const checked = Array.from(document.querySelectorAll('.tx-select:checked'));
        if (checked.length === 0) {
            alert('Please select at least one transaction to delete');
            return;
        }
        const confirmed = confirm(`Delete ${checked.length} selected transaction(s)? This cannot be undone.`);
        if (!confirmed) return;
        checked.forEach(chk => {
            const id = chk.getAttribute('data-id');
            if (id) {
                Transactions.deleteTransaction(id);
            }
        });
        this.applyHistoryFilters();
        alert('Selected transaction(s) deleted');
    },

    displayTransactions(transactions) {
        const container = document.getElementById('transactionsList');
        
        if (transactions.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">No transactions found</p>';
            return;
        }

        container.innerHTML = '';
        transactions.forEach(transaction => {
            const item = document.createElement('div');
            item.className = 'transaction-item';
            
            const itemsPreview = transaction.items
                .filter(i => i.quantity > 0)
                .slice(0, 3)
                .map(i => `${i.itemName} (${i.quantity})`)
                .join(', ');
            
            item.innerHTML = `
                <div class="transaction-header">
                    <div style="display:flex;align-items:center;gap:8px;">
                        <input type="checkbox" class="tx-select" data-id="${transaction.id}">
                    </div>
                    <div class="transaction-info">
                        <div class="transaction-bar">${transaction.barName} (${transaction.barLocation})</div>
                        <div class="transaction-details">
                            ${transaction.groupName} | ${transaction.date} ${transaction.time}
                        </div>
                    </div>
                    <div class="transaction-actions">
                        <button class="btn btn-primary btn-small view-transaction" data-id="${transaction.id}">View</button>
                        <button class="btn btn-success btn-small share-transaction" data-id="${transaction.id}">Share</button>
                    </div>
                </div>
                <div class="transaction-items-preview">
                    Items: ${itemsPreview}${transaction.items.filter(i => i.quantity > 0).length > 3 ? '...' : ''}
                </div>
                <div class="transaction-total">Total: ${Calculator.formatCurrency(transaction.total)}</div>
            `;
            
            item.querySelector('.view-transaction').addEventListener('click', () => {
                this.showTransactionDetails(transaction.id);
            });
            
            item.querySelector('.share-transaction').addEventListener('click', () => {
                this.shareTransaction(transaction.id);
            });
            
            container.appendChild(item);
        });
    },

    showTransactionDetails(id) {
        const transaction = Transactions.getTransactionById(id);
        if (!transaction) return;

        const modal = document.getElementById('transactionModal');
        const details = document.getElementById('transactionDetails');
        
        let html = `
            <h2>Transaction Details</h2>
            <div style="margin: 20px 0;">
                <p><strong>Date:</strong> ${transaction.date}</p>
                <p><strong>Time:</strong> ${transaction.time}</p>
                <p><strong>Company:</strong> ${transaction.companyName || this.currentCompanyName}</p>
                <p><strong>Bar:</strong> ${transaction.barName} (${transaction.barLocation})</p>
                <p><strong>Group:</strong> ${transaction.groupName}</p>
            </div>
            <table class="rates-table" style="margin-top: 20px;">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Quantity</th>
                        <th>Rate</th>
                        <th>Subtotal</th>
                    </tr>
                </thead>
                <tbody>
        `;

        transaction.items.forEach(item => {
            if (item.quantity > 0) {
                html += `
                    <tr>
                        <td>${item.itemName}</td>
                        <td>${item.quantityExpr && /[+\-*/]/.test(item.quantityExpr) ? `${item.quantityExpr} = ${item.quantity}` : item.quantity}</td>
                        <td>₹${item.rate.toFixed(2)} <span style="font-size: 11px; color: #666;">(${item.rateSource})</span></td>
                        <td>₹${item.subtotal.toFixed(2)}</td>
                    </tr>
                `;
            }
        });

        html += `
                </tbody>
            </table>
            <div style="text-align: right; margin-top: 20px; font-size: 20px; font-weight: bold;">
                Total: ${Calculator.formatCurrency(transaction.total)}
            </div>
        `;

        details.innerHTML = html;
        modal.style.display = 'block';

        document.getElementById('shareWhatsApp').onclick = () => {
            Export.shareToWhatsApp(transaction);
        };

        document.getElementById('downloadBill').onclick = () => {
            Export.downloadBillAsPDF(transaction);
        };
    },

    shareTransaction(id) {
        const transaction = Transactions.getTransactionById(id);
        if (transaction) {
            Export.shareToWhatsApp(transaction);
        }
    },

    // Reports Section
    setupReports() {
        document.getElementById('generateReport').addEventListener('click', () => {
            this.generateReport();
        });

        document.getElementById('downloadReport').addEventListener('click', () => {
            this.downloadReport();
        });

        // Per-bar monthly bill controls
        document.getElementById('generateBarBill').addEventListener('click', () => {
            this.generateBarBill();
        });
        document.getElementById('downloadBarBill').addEventListener('click', () => {
            if (this._currentBarInvoice) {
                Export.downloadBarMonthlyBillPDF(this._currentBarInvoice);
            }
        });
        document.getElementById('shareBarBill').addEventListener('click', async () => {
            if (this._currentBarInvoice) {
                await Export.shareBarMonthlyBill(this._currentBarInvoice);
            }
        });
    },

    loadReportsData() {
        // Set current month as default
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        document.getElementById('reportMonth').value = month;

        // Populate bar selector
        const select = document.getElementById('reportBarSelect');
        if (select) {
            select.innerHTML = '<option value="">Select Bar</option>';
            const bars = getAllBars();
            bars.forEach(bar => {
                const option = document.createElement('option');
                option.value = bar.id;
                option.textContent = `${bar.name} (${bar.location}) - ${bar.groupName}`;
                select.appendChild(option);
            });
        }
    },

    generateReport() {
        const monthInput = document.getElementById('reportMonth').value;
        if (!monthInput) {
            alert('Please select a month');
            return;
        }

        const [year, month] = monthInput.split('-');
        const report = Reports.generateMonthlyReport(parseInt(month), parseInt(year));

        const container = document.getElementById('reportResults');
        let html = `
            <div class="report-section">
                <h3>Overall Summary</h3>
                <p><strong>Total Transactions:</strong> ${report.totalTransactions}</p>
                <p><strong>Total Amount:</strong> ${Calculator.formatCurrency(report.overall.totalAmount)}</p>
            </div>

            <div class="report-section">
                <h3>Group Summary</h3>
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>Group</th>
                            <th>Transactions</th>
                            <th>Total Amount</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        Object.values(report.groups).forEach(group => {
            html += `
                <tr>
                    <td>${group.groupName}</td>
                    <td>${group.totalTransactions}</td>
                    <td>${Calculator.formatCurrency(group.totalAmount)}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>

            <div class="report-section">
                <h3>Bar Summary</h3>
                <table class="report-table">
                    <thead>
                        <tr>
                            <th>Bar</th>
                            <th>Location</th>
                            <th>Group</th>
                            <th>Transactions</th>
                            <th>Total Amount</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        Object.values(report.bars).forEach(bar => {
            html += `
                <tr>
                    <td>${bar.barName}</td>
                    <td>${bar.barLocation}</td>
                    <td>${bar.groupName}</td>
                    <td>${bar.totalTransactions}</td>
                    <td>${Calculator.formatCurrency(bar.totalAmount)}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </div>
        `;

        container.innerHTML = html;
        document.getElementById('downloadReport').style.display = 'inline-block';
        document.getElementById('downloadReport').onclick = () => {
            Export.downloadMonthlyReport(report);
        };
    },

    downloadReport() {
        // Handled in generateReport
    },

    generateBarBill() {
        const monthInput = document.getElementById('reportMonth').value;
        const barIdStr = document.getElementById('reportBarSelect').value;
        if (!monthInput) {
            alert('Please select a month');
            return;
        }
        if (!barIdStr) {
            alert('Please select a bar');
            return;
        }
        const [year, month] = monthInput.split('-');
        const invoice = Reports.getBarMonthlyInvoice(parseInt(barIdStr), parseInt(month), parseInt(year));
        if (!invoice) {
            alert('No data for selected bar and month');
            return;
        }
        this._currentBarInvoice = invoice;
        const html = Export.generateBarMonthlyBillHTML(invoice);
        const preview = document.getElementById('barBillPreview');
        preview.innerHTML = html;
        document.getElementById('downloadBarBill').style.display = 'inline-block';
        document.getElementById('shareBarBill').style.display = 'inline-block';
    },

    // Modal
    setupModal() {
        const modal = document.getElementById('transactionModal');
        const closeBtn = document.querySelector('.close');
        
        closeBtn.onclick = () => {
            modal.style.display = 'none';
        };

        window.onclick = (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        };
    },

    // Date/Time
    updateDateTime() {
        const now = new Date();
        const date = Transactions.formatDate(now);
        const time = Transactions.formatTime(now);
        
        const dateEl = document.getElementById('currentDate');
        const timeEl = document.getElementById('currentTime');
        
        if (dateEl) dateEl.textContent = `Date: ${date}`;
        if (timeEl) timeEl.textContent = `Time: ${time}`;
    },

    updateAppTitle() {
        const titleEl = document.getElementById('appTitle');
        if (titleEl) {
            titleEl.textContent = this.currentCompanyName;
        }
    }
};
// ====== Add below at the very end of js/app.js (append-only) ======
(function attachAddButtonsOnce() {
    function ensureBtn(container, id, label, onClick) {
        if (!container || document.getElementById(id)) return;
        const btn = document.createElement('button');
        btn.id = id;
        btn.type = 'button';
        btn.textContent = label;
        btn.className = 'btn btn-primary btn-small';
        btn.style.marginLeft = '8px';
        btn.addEventListener('click', onClick);
        container.appendChild(btn);
    }

    // Wait for DOM if not ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', attachAddButtonsOnce);
        return;
    }

    // Add Group button next to Group select
    const groupWrap = document.querySelector('.select-group');
    ensureBtn(groupWrap, 'addGroupBtn', 'Add Group', () => {
        const name = prompt('Enter new group name:');
        if (!name) return;
        try {
            const g = addGroup(name.trim());
            // Refresh your existing selects using your existing functions
            if (typeof App !== 'undefined' && App.populateGroups) {
                App.populateGroups();
                // set newly created group as selected
                const groupSel = document.getElementById('groupSelect');
                if (groupSel) groupSel.value = g.id;
                // Refresh bars list for that group
                if (App.populateBars) App.populateBars(g.id);
            } else {
                location.reload();
            }
            alert(`Group "${g.name}" added.`);
        } catch (e) {
            alert('Failed to add group: ' + e.message);
            console.error(e);
        }
    });

    // Add Bar button next to Bar select
    const barWrap = document.querySelector('.select-bar');
    ensureBtn(barWrap, 'addBarBtn', 'Add Bar', () => {
        const groupSel = document.getElementById('groupSelect');
        const groupId = groupSel ? groupSel.value : '';
        if (!groupId) { alert('Please select a Group first.'); return; }

        const barName = prompt('Enter new bar name:');
        if (!barName) return;
        const location = prompt('Enter bar location (optional):') || '';

        try {
            const b = addBarToGroup(Number(groupId), barName.trim(), location.trim());
            if (typeof App !== 'undefined') {
                if (App.populateGroups) App.populateGroups();
                if (App.populateBars) App.populateBars(groupId);
                // select the new bar
                const barSel = document.getElementById('barSelect');
                if (barSel) barSel.value = b.id;
                // reload item grid to reflect any bar-level rates, etc.
                if (App.loadItemsGrid) App.loadItemsGrid();
            } else {
                location.reload();
            }
            alert(`Bar "${b.name}" added.`);
        } catch (e) {
            alert('Failed to add bar: ' + e.message);
            console.error(e);
        }
    });
})();

