// Calculation logic for billing

const Calculator = {
    // Sanitize an arithmetic expression to digits, operators, dot, spaces, and parentheses
    sanitizeExpression(expr) {
        if (typeof expr !== 'string') {
            return '';
        }
        return expr.replace(/[^0-9+\-*/().\s]/g, '');
    },

    // Safely evaluate a math expression supporting +, -, *, /, parentheses
    evaluateExpression(expr) {
        if (expr === null || expr === undefined) return 0;
        if (typeof expr === 'number') return isFinite(expr) ? expr : 0;
        const sanitized = this.sanitizeExpression(String(expr));
        if (sanitized.trim() === '') return 0;
        try {
            // Use Function constructor with sanitized input to avoid identifiers
            // eslint-disable-next-line no-new-func
            const fn = new Function(`return (${sanitized})`);
            const val = fn();
            const num = Number(val);
            return isFinite(num) ? num : 0;
        } catch (e) {
            return 0;
        }
    },
    // Calculate subtotal for a single item
    calculateSubtotal(itemId, quantity, rate) {
        const qty = this.evaluateExpression(quantity);
        const rt = parseFloat(rate) || 0;
        return qty * rt;
    },

    // Calculate total for all items
    calculateTotal(items) {
        let total = 0;
        items.forEach(item => {
            if (item.rate) {
                total += this.calculateSubtotal(item.itemId, item.quantity, item.rate);
            }
        });
        return total;
    },

    // Format currency
    formatCurrency(amount) {
        return '₹' + parseFloat(amount).toFixed(2);
    },

    // Calculate totals for transaction items
    calculateTransactionTotals(transactionItems) {
        const totals = {
            itemTotals: {},
            grandTotal: 0
        };

        transactionItems.forEach(item => {
            const subtotal = this.calculateSubtotal(item.itemId, item.quantity, item.rate);
            totals.itemTotals[item.itemId] = subtotal;
            totals.grandTotal += subtotal;
        });

        return totals;
    }
};

