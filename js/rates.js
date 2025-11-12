// Hierarchical rate management (group rates + individual bar rates)

const Rates = {
    // Get effective rate for a bar and item (individual bar rate takes priority over group rate)
    getEffectiveRate(barId, itemId) {
        // Get bar info
        const bar = getBarById(barId);
        if (!bar) return { rate: 0, source: 'none' };

        // Check for individual bar rate first
        const barRates = Storage.get('barRates', {});
        if (barRates[barId] && barRates[barId][itemId] !== undefined && barRates[barId][itemId] !== null && barRates[barId][itemId] !== '') {
            return {
                rate: parseFloat(barRates[barId][itemId]) || 0,
                source: 'bar'
            };
        }

        // Fall back to group rate
        const groupRates = Storage.get('groupRates', {});
        if (groupRates[bar.groupId] && groupRates[bar.groupId][itemId] !== undefined && groupRates[bar.groupId][itemId] !== null && groupRates[bar.groupId][itemId] !== '') {
            return {
                rate: parseFloat(groupRates[bar.groupId][itemId]) || 0,
                source: 'group'
            };
        }

        // Default to 0
        return { rate: 0, source: 'none' };
    },

    // Set group rate
    setGroupRate(groupId, itemId, rate) {
        const groupRates = Storage.get('groupRates', {});
        if (!groupRates[groupId]) {
            groupRates[groupId] = {};
        }
        groupRates[groupId][itemId] = parseFloat(rate) || 0;
        Storage.save('groupRates', groupRates);
        return true;
    },

    // Set individual bar rate (override)
    setBarRate(barId, itemId, rate) {
        const barRates = Storage.get('barRates', {});
        if (!barRates[barId]) {
            barRates[barId] = {};
        }
        barRates[barId][itemId] = parseFloat(rate) || 0;
        Storage.save('barRates', barRates);
        return true;
    },

    // Remove individual bar rate (to fall back to group rate)
    removeBarRate(barId, itemId) {
        const barRates = Storage.get('barRates', {});
        if (barRates[barId]) {
            delete barRates[barId][itemId];
            if (Object.keys(barRates[barId]).length === 0) {
                delete barRates[barId];
            }
            Storage.save('barRates', barRates);
        }
        return true;
    },

    // Get all group rates
    getAllGroupRates() {
        return Storage.get('groupRates', {});
    },

    // Get all bar rates
    getAllBarRates() {
        return Storage.get('barRates', {});
    },

    // Get rate for a specific group and item
    getGroupRate(groupId, itemId) {
        const groupRates = Storage.get('groupRates', {});
        return groupRates[groupId] && groupRates[groupId][itemId] !== undefined 
            ? parseFloat(groupRates[groupId][itemId]) || 0 
            : 0;
    },

    // Get rate for a specific bar and item (individual only, not effective)
    getBarRate(barId, itemId) {
        const barRates = Storage.get('barRates', {});
        return barRates[barId] && barRates[barId][itemId] !== undefined 
            ? parseFloat(barRates[barId][itemId]) || 0 
            : null;
    },

    // Set multiple group rates at once
    setGroupRates(groupId, rates) {
        const groupRates = Storage.get('groupRates', {});
        groupRates[groupId] = {};
        Object.keys(rates).forEach(itemId => {
            groupRates[groupId][itemId] = parseFloat(rates[itemId]) || 0;
        });
        Storage.save('groupRates', groupRates);
        return true;
    },

    // Set multiple bar rates at once
    setBarRates(barId, rates) {
        const barRates = Storage.get('barRates', {});
        barRates[barId] = {};
        Object.keys(rates).forEach(itemId => {
            barRates[barId][itemId] = parseFloat(rates[itemId]) || 0;
        });
        Storage.save('barRates', barRates);
        return true;
    }
};

