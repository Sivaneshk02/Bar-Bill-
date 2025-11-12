// Monthly reports and totalization

const Reports = {
    // Generate monthly report
    generateMonthlyReport(month, year) {
        const transactions = Transactions.getTransactionsByMonth(month, year);
        
        const report = {
            month,
            year,
            totalTransactions: transactions.length,
            bars: {},
            groups: {},
            overall: {
                totalAmount: 0,
                items: {}
            }
        };

        // Process each transaction
        transactions.forEach(transaction => {
            const barId = transaction.barId;
            const groupId = transaction.groupId;

            // Initialize bar if not exists
            if (!report.bars[barId]) {
                report.bars[barId] = {
                    barId: barId,
                    barName: transaction.barName,
                    barLocation: transaction.barLocation,
                    groupId: groupId,
                    groupName: transaction.groupName,
                    totalTransactions: 0,
                    totalAmount: 0,
                    items: {}
                };
            }

            // Initialize group if not exists
            if (!report.groups[groupId]) {
                report.groups[groupId] = {
                    groupId: groupId,
                    groupName: transaction.groupName,
                    totalTransactions: 0,
                    totalAmount: 0,
                    bars: {}
                };
            }

            // Update bar totals
            report.bars[barId].totalTransactions++;
            report.bars[barId].totalAmount += transaction.total;

            // Update group totals
            report.groups[groupId].totalTransactions++;
            report.groups[groupId].totalAmount += transaction.total;

            // Update overall totals
            report.overall.totalAmount += transaction.total;

            // Process items
            transaction.items.forEach(item => {
                // Bar items
                if (!report.bars[barId].items[item.itemId]) {
                    report.bars[barId].items[item.itemId] = {
                        itemId: item.itemId,
                        itemName: item.itemName,
                        totalQuantity: 0,
                        totalAmount: 0
                    };
                }
                report.bars[barId].items[item.itemId].totalQuantity += item.quantity;
                report.bars[barId].items[item.itemId].totalAmount += item.subtotal;

                // Overall items
                if (!report.overall.items[item.itemId]) {
                    report.overall.items[item.itemId] = {
                        itemId: item.itemId,
                        itemName: item.itemName,
                        totalQuantity: 0,
                        totalAmount: 0
                    };
                }
                report.overall.items[item.itemId].totalQuantity += item.quantity;
                report.overall.items[item.itemId].totalAmount += item.subtotal;
            });
        });

        // Calculate group bar totals
        Object.keys(report.groups).forEach(groupId => {
            const group = report.groups[groupId];
            const barsInGroup = Object.values(report.bars).filter(b => b.groupId === parseInt(groupId));
            
            barsInGroup.forEach(bar => {
                group.bars[bar.barId] = {
                    barName: bar.barName,
                    totalAmount: bar.totalAmount,
                    totalTransactions: bar.totalTransactions
                };
            });
        });

        return report;
    },

    // Get summary for a specific bar in a month
    getBarMonthlySummary(barId, month, year) {
        const report = this.generateMonthlyReport(month, year);
        return report.bars[barId] || null;
    },

    // Get summary for a specific group in a month
    getGroupMonthlySummary(groupId, month, year) {
        const report = this.generateMonthlyReport(month, year);
        return report.groups[groupId] || null;
    },

    // Build full invoice data for a bar in a given month
    getBarMonthlyInvoice(barId, month, year) {
        const summary = this.getBarMonthlySummary(barId, month, year);
        if (!summary) return null;

        // Collect transactions for this bar and month
        const allTx = Transactions.getTransactionsByMonth(month, year).filter(t => t.barId === parseInt(barId));
        // Flatten item totals by itemId with names
        const items = Object.values(summary.items).map(i => ({
            itemId: i.itemId,
            itemName: i.itemName,
            totalQuantity: i.totalQuantity,
            totalAmount: i.totalAmount
        }));

        return {
            month,
            year,
            barId: summary.barId || barId,
            barName: summary.barName,
            barLocation: summary.barLocation,
            groupId: summary.groupId,
            groupName: summary.groupName,
            totalTransactions: summary.totalTransactions,
            totalAmount: summary.totalAmount,
            items,
            transactions: allTx
        };
    }
};

