// Transaction management with date/time tracking

const Transactions = {
    // Save a new transaction
    saveTransaction(barId, items, total, companyName) {
        const bar = getBarById(barId);
        if (!bar) {
            throw new Error('Bar not found');
        }

        const now = new Date();
        const transaction = {
            id: Date.now().toString(),
            date: this.formatDate(now),
            time: this.formatTime(now),
            timestamp: now.getTime(),
            barId: barId,
            barName: bar.name,
            barLocation: bar.location,
            groupId: bar.groupId,
            groupName: bar.groupName,
            companyName: companyName || Storage.get('companyName') || 'Irusappan Enterprises',
            items: items.map(item => ({
                itemId: item.itemId,
                itemName: item.itemName,
                quantity: parseFloat(item.quantity) || 0,
                quantityExpr: item.quantityExpr || null,
                rate: parseFloat(item.rate) || 0,
                rateSource: item.rateSource || 'none',
                subtotal: Calculator.calculateSubtotal(item.itemId, item.quantity, item.rate)
            })),
            total: parseFloat(total) || 0,
            createdAt: now.toISOString()
        };

        const transactions = Storage.get('transactions', []);
        transactions.unshift(transaction); // Add to beginning
        Storage.save('transactions', transactions);

        return transaction;
    },

    // Get all transactions
    getAllTransactions() {
        return Storage.get('transactions', []);
    },

    // Get transaction by ID
    getTransactionById(id) {
        const transactions = Storage.get('transactions', []);
        return transactions.find(t => t.id === id);
    },

    // Filter transactions by date range
    getTransactionsByDateRange(startDate, endDate) {
        const transactions = Storage.get('transactions', []);
        const start = new Date(startDate).getTime();
        const end = new Date(endDate).getTime() + 86400000; // Add one day to include end date

        return transactions.filter(t => {
            const txDate = new Date(t.date).getTime();
            return txDate >= start && txDate < end;
        });
    },

    // Filter transactions by bar
    getTransactionsByBar(barId) {
        const transactions = Storage.get('transactions', []);
        return transactions.filter(t => t.barId === barId);
    },

    // Filter transactions by group
    getTransactionsByGroup(groupId) {
        const transactions = Storage.get('transactions', []);
        return transactions.filter(t => t.groupId === groupId);
    },

    // Get transactions by month and year
    getTransactionsByMonth(month, year) {
        const transactions = Storage.get('transactions', []);
        return transactions.filter(t => {
            const txDate = new Date(t.date);
            return txDate.getMonth() + 1 === month && txDate.getFullYear() === year;
        });
    },

    // Delete transaction
    deleteTransaction(id) {
        const transactions = Storage.get('transactions', []);
        const filtered = transactions.filter(t => t.id !== id);
        Storage.save('transactions', filtered);
        return true;
    },

    // Format date as DD/MM/YYYY
    formatDate(date) {
        const d = new Date(date);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    },

    // Format time as HH:MM
    formatTime(date) {
        const d = new Date(date);
        const hours = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    },

    // Get current date/time
    getCurrentDateTime() {
        const now = new Date();
        return {
            date: this.formatDate(now),
            time: this.formatTime(now),
            timestamp: now.getTime()
        };
    }
};

