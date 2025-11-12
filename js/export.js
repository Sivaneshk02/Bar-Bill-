// Export and WhatsApp sharing functionality

const Export = {
    // Format bill text for WhatsApp
    formatBillForWhatsApp(transaction) {
        let bill = `*Bar Invoice*\n`;
        bill += `Date: ${transaction.date}\n`;
        bill += `Time: ${transaction.time}\n`;
        bill += `Bar: ${transaction.barName} (${transaction.barLocation})\n`;
        bill += `Group: ${transaction.groupName}\n\n`;
        bill += `*Items:*\n`;

        transaction.items.forEach((item, index) => {
            if (item.quantity > 0) {
                bill += `${index + 1}. ${item.itemName} - Qty: ${item.quantity} @ ₹${item.rate.toFixed(2)} = ₹${item.subtotal.toFixed(2)}\n`;
            }
        });

        bill += `\n*Total: ₹${transaction.total.toFixed(2)}*`;

        return bill;
    },

    // Generate WhatsApp share link
    generateWhatsAppLink(transaction) {
        const billText = this.formatBillForWhatsApp(transaction);
        const encodedText = encodeURIComponent(billText);
        return `https://wa.me/?text=${encodedText}`;
    },

    // Share transaction bill as PDF via WhatsApp when possible; fallback to download
    async shareToWhatsApp(transaction) {
        const html = this.generateBillHTML(transaction);
        const fileName = `Bill_${transaction.barName}_${transaction.date.replace(/\//g, '-')}.pdf`;
        if (window.html2pdf && navigator.canShare) {
            try {
                const container = document.createElement('div');
                container.innerHTML = html;
                const worker = window.html2pdf().from(container).set({ html2canvas: { scale: 2 } });
                const pdfBlob = await worker.outputPdf('blob');
                const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
                if (navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], title: fileName });
                    return;
                }
            } catch (e) {
                // fall through to fallback
            }
        }
        // Fallback: download the PDF and open WhatsApp; user can attach manually
        if (window.html2pdf) {
            const container = document.createElement('div');
            container.innerHTML = html;
            window.html2pdf().from(container).set({ filename: fileName, html2canvas: { scale: 2 } }).save();
        }
        window.open('https://wa.me/', '_blank');
    },

    // Download bill as text file
    downloadBillAsText(transaction) {
        const billText = this.formatBillForWhatsApp(transaction);
        const blob = new Blob([billText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Bill_${transaction.barName}_${transaction.date.replace(/\//g, '-')}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    // Generate bill HTML for printing
    generateBillHTML(transaction) {
        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Bill - ${transaction.barName}</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
                .bill-info { margin: 10px 0; }
                .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                .items-table th, .items-table td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
                .items-table th { background-color: #f2f2f2; }
                .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
            </style>
        </head>
        <body>
            <div class="header">
                <div style="font-size:13px;color:#666;">Sri irusayee Amman thunai</div>
                <h1>${transaction.companyName || 'Irusappan Enterprises'}</h1>
            </div>
            <div class="bill-info">
                <p><strong>Date:</strong> ${transaction.date}</p>
                <p><strong>Time:</strong> ${transaction.time}</p>
                <p><strong>Bar:</strong> ${transaction.barName} (${transaction.barLocation})</p>
                <p><strong>Group:</strong> ${transaction.groupName}</p>
            </div>
            <table class="items-table">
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
                        <td>₹${item.rate.toFixed(2)}</td>
                        <td>₹${item.subtotal.toFixed(2)}</td>
                    </tr>
                `;
            }
        });

        html += `
                </tbody>
            </table>
            <div class="total">
                <p>Total: ₹${transaction.total.toFixed(2)}</p>
            </div>
        </body>
        </html>
        `;

        return html;
    },

    // Download bill as HTML/PDF (use html2pdf if available; fallback to print)
    downloadBillAsPDF(transaction) {
        const html = this.generateBillHTML(transaction);
        const fileName = `Bill_${transaction.barName}_${transaction.date.replace(/\//g, '-')}.pdf`;
        if (window.html2pdf) {
            const container = document.createElement('div');
            container.innerHTML = html;
            window.html2pdf().from(container).set({ filename: fileName, html2canvas: { scale: 2 } }).save();
        } else {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(html);
        printWindow.document.close();
        setTimeout(() => {
            printWindow.print();
        }, 250);
        }
    },

    // Export monthly report as text
    exportMonthlyReport(report) {
        let reportText = `Monthly Report - ${report.month}/${report.year}\n`;
        reportText += `Total Transactions: ${report.totalTransactions}\n`;
        reportText += `Overall Total: ₹${report.overall.totalAmount.toFixed(2)}\n\n`;

        // Group summaries
        Object.values(report.groups).forEach(group => {
            reportText += `\n${group.groupName}\n`;
            reportText += `  Total: ₹${group.totalAmount.toFixed(2)}\n`;
            reportText += `  Transactions: ${group.totalTransactions}\n`;
        });

        // Bar summaries
        reportText += `\n\nBar Details:\n`;
        Object.values(report.bars).forEach(bar => {
            reportText += `\n${bar.barName} (${bar.barLocation})\n`;
            reportText += `  Group: ${bar.groupName}\n`;
            reportText += `  Total: ₹${bar.totalAmount.toFixed(2)}\n`;
            reportText += `  Transactions: ${bar.totalTransactions}\n`;
        });

        return reportText;
    },

    // Download monthly report
    downloadMonthlyReport(report) {
        const reportText = this.exportMonthlyReport(report);
        const blob = new Blob([reportText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Monthly_Report_${report.month}_${report.year}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    // Generate per-bar monthly bill HTML
    generateBarMonthlyBillHTML(invoice) {
        let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>${invoice.barName} - ${String(invoice.month).padStart(2, '0')}/${invoice.year} Bill</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
                .bill-info { margin: 10px 0; }
                .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                .items-table th, .items-table td { padding: 8px; text-align: left; border-bottom: 1px solid #ddd; }
                .items-table th { background-color: #f2f2f2; }
                .tx-table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 12px; }
                .tx-table th, .tx-table td { padding: 6px; text-align: left; border-bottom: 1px solid #eee; }
                .total { text-align: right; font-size: 18px; font-weight: bold; margin-top: 20px; }
            </style>
        </head>
        <body>
            <div class="header">
                <div style="font-size:13px;color:#666;">Sri irusayee Amman thunai</div>
                <h1>${(window && window.localStorage && localStorage.getItem('companyName')) ? JSON.parse(JSON.stringify(localStorage.getItem('companyName'))).replace(/^"|"$/g,'') : 'Irusappan Enterprises'}</h1>
                <div style="margin-top:6px;">${invoice.barName} - Monthly Bill</div>
                <div>${String(invoice.month).padStart(2, '0')}/${invoice.year}</div>
            </div>
            <div class="bill-info">
                <p><strong>Bar:</strong> ${invoice.barName} (${invoice.barLocation})</p>
                <p><strong>Group:</strong> ${invoice.groupName}</p>
                <p><strong>Transactions:</strong> ${invoice.totalTransactions}</p>
            </div>
            <h3>Item Summary</h3>
            <table class="items-table">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Total Quantity</th>
                        <th>Total Amount</th>
                    </tr>
                </thead>
                <tbody>
        `;

        invoice.items.forEach(row => {
            if (row.totalQuantity > 0) {
                html += `
                    <tr>
                        <td>${row.itemName}</td>
                        <td>${row.totalQuantity}</td>
                        <td>₹${Number(row.totalAmount).toFixed(2)}</td>
                    </tr>
                `;
            }
        });

        html += `
                </tbody>
            </table>
            <h3>Transactions</h3>
            <table class="tx-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Total</th>
                    </tr>
                </thead>
                <tbody>
        `;

        invoice.transactions.forEach(tx => {
            html += `
                <tr>
                    <td>${tx.date}</td>
                    <td>${tx.time}</td>
                    <td>₹${Number(tx.total).toFixed(2)}</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            <div class="total">
                <p>Total: ₹${Number(invoice.totalAmount).toFixed(2)}</p>
            </div>
        </body>
        </html>
        `;

        return html;
    },

    // Download per-bar monthly bill PDF
    downloadBarMonthlyBillPDF(invoice) {
        const html = this.generateBarMonthlyBillHTML(invoice);
        const fileName = `Monthly_Bill_${invoice.barName}_${invoice.year}-${String(invoice.month).padStart(2,'0')}.pdf`;
        if (window.html2pdf) {
            const container = document.createElement('div');
            container.innerHTML = html;
            return window.html2pdf().from(container).set({ filename: fileName, html2canvas: { scale: 2 } }).save();
        } else {
            const printWindow = window.open('', '_blank');
            printWindow.document.write(html);
            printWindow.document.close();
            setTimeout(() => printWindow.print(), 250);
        }
    },

    // Share per-bar monthly bill via WhatsApp (Android: share PDF; Desktop: text fallback)
    async shareBarMonthlyBill(invoice) {
        const html = this.generateBarMonthlyBillHTML(invoice);
        const fileName = `Monthly_Bill_${invoice.barName}_${invoice.year}-${String(invoice.month).padStart(2,'0')}.pdf`;

        const summaryText = `*Monthly Bill*\nBar: ${invoice.barName} (${invoice.barLocation})\nGroup: ${invoice.groupName}\nMonth: ${String(invoice.month).padStart(2,'0')}/${invoice.year}\nTotal: ₹${Number(invoice.totalAmount).toFixed(2)}`;

        if (window.html2pdf && navigator.canShare) {
            try {
                const container = document.createElement('div');
                container.innerHTML = html;
                // Generate PDF blob
                const opt = { html2canvas: { scale: 2 } };
                const worker = window.html2pdf().from(container).set(opt);
                const pdfBlob = await worker.outputPdf('blob');
                const file = new File([pdfBlob], fileName, { type: 'application/pdf' });
                if (navigator.canShare({ files: [file] })) {
                    await navigator.share({ files: [file], text: summaryText, title: fileName });
                    return;
                }
            } catch (e) {
                // fall through to text
            }
        }
        // Fallback: WhatsApp text link
        const encoded = encodeURIComponent(summaryText);
        window.open(`https://wa.me/?text=${encoded}`, '_blank');
    }
};

