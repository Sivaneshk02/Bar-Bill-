// LocalStorage utility functions for data persistence

const Storage = {
    // Save data to localStorage
    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('Error saving to localStorage:', e);
            return false;
        }
    },

    // Get data from localStorage
    get(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.error('Error reading from localStorage:', e);
            return defaultValue;
        }
    },

    // Remove data from localStorage
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            console.error('Error removing from localStorage:', e);
            return false;
        }
    },

    // Clear all app data
    clear() {
        try {
            localStorage.removeItem('groupRates');
            localStorage.removeItem('barRates');
            localStorage.removeItem('transactions');
            localStorage.removeItem('bars');
            return true;
        } catch (e) {
            console.error('Error clearing localStorage:', e);
            return false;
        }
    },

    // Initialize default data structure
    initialize() {
        // Initialize group rates if not exists
        if (!Storage.get('groupRates')) {
            Storage.save('groupRates', {});
        }
        
        // Initialize bar rates if not exists
        if (!Storage.get('barRates')) {
            Storage.save('barRates', {});
        }
        
        // Initialize transactions if not exists
        if (!Storage.get('transactions')) {
            Storage.save('transactions', []);
        }
    }
};

