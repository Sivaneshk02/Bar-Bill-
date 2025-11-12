// js/groups.js
// --- Static groups (existing data preserved) ---
const Groups = [
    {
        id: 1,
        name: 'Sudharam Group',
        bars: [
            { id: 1, name: 'Sudharam Bar', location: 'KKL' },
            { id: 2, name: 'Fathima bar', location: 'thirunallur' },
            { id: 3, name: 'Dass wines', location: 'kkl' },
            { id: 4, name: 'SSM bar', location: 'Kilinjalmedu' },
            { id: 5, name: 'Apple bar', location: 'Ponavani' }
        ]
    },
    {
        id: 2,
        name: 'Balaguru Group',
        bars: [
            { id: 6, name: 'Balaguru nadaru', location: 'nalathur' },
            { id: 7, name: 'Raj quality bar', location: 'Poovam' },
            { id: 8, name: 'Apollo bar', location: 'KKL' },
            { id: 9, name: 'SC nathan bar', location: 'Vilithur' },
            { id: 10, name: 'Jay wines', location: 'Ponakavadi' },
            { id: 11, name: 'Rasi wines', location: 'nedugadu' }
        ]
    },
    {
        id: 3,
        name: 'City Bar Group',
        bars: [
            { id: 12, name: 'City bar', location: 'vanjur' },
            { id: 13, name: 'Sona bar', location: 'vanjur' },
            { id: 14, name: 'JJ wine', location: 'T.R pattinam' }
        ]
    },
    {
        id: 4,
        name: 'Jothi Bar Group',
        bars: [
            { id: 15, name: 'Jothi bar', location: 'vilithur' },
            { id: 16, name: 'VRN bar', location: 'KKL' }
        ]
    },
    {
        id: 5,
        name: 'Ashok Group',
        bars: [
            { id: 17, name: 'Ashok wines', location: 'T.R pattinam' },
            { id: 18, name: 'City tower', location: 'vanjur' },
            { id: 19, name: 'Kumaran bar', location: 'kkl' }
        ]
    },
    {
        id: 6,
        name: 'Deva',
        bars: [
            { id: 20, name: 'Deva bar', location: 'KKL' }
        ]
    }
];

// --- LocalStorage key for custom user-created groups/bars ---
const CUSTOM_GROUPS_KEY = 'customGroups_v1';

// internal unique id generator (timestamp + counter)
let _idCounter = 0;
function _generateId() {
    _idCounter += 1;
    return Date.now() + _idCounter;
}

// Read custom groups from storage
function _getCustomGroups() {
    try {
        const raw = localStorage.getItem(CUSTOM_GROUPS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.error('Error reading custom groups from storage', e);
        return [];
    }
}

// Save custom groups to storage
function _saveCustomGroups(list) {
    try {
        localStorage.setItem(CUSTOM_GROUPS_KEY, JSON.stringify(list || []));
    } catch (e) {
        console.error('Error saving custom groups to storage', e);
    }
}

// Merge static Groups + customGroups into a single array (deep copy)
function _buildCombinedGroups() {
    const combined = JSON.parse(JSON.stringify(Groups));
    const custom = _getCustomGroups();
    custom.forEach(cg => {
        const bars = Array.isArray(cg.bars) ? cg.bars : [];
        combined.push({
            id: cg.id,
            name: cg.name,
            bars: bars.map(b => ({ id: b.id, name: b.name, location: b.location || '' }))
        });
    });
    return combined;
}

// Build flat bar list from combined groups (fresh each call)
function _buildAllBars() {
    const combined = _buildCombinedGroups();
    const all = [];
    combined.forEach(group => {
        (group.bars || []).forEach(bar => {
            all.push({
                id: bar.id,
                name: bar.name,
                location: bar.location || '',
                groupId: group.id,
                groupName: group.name
            });
        });
    });
    return all;
}

// Public API (read-only helpers)
function getAllGroups() {
    return _buildCombinedGroups();
}

function getAllBars() {
    return _buildAllBars();
}

function getGroupById(id) {
    if (id === undefined || id === null) return null;
    const gid = Number(id);
    return getAllGroups().find(g => Number(g.id) === gid) || null;
}

function getBarById(id) {
    if (id === undefined || id === null) return null;
    const bid = Number(id);
    return getAllBars().find(b => Number(b.id) === bid) || null;
}

function getBarsByGroupId(groupId) {
    if (groupId === undefined || groupId === null) return [];
    const gid = Number(groupId);
    const g = getAllGroups().find(x => Number(x.id) === gid);
    if (!g) return [];
    return (g.bars || []).map(b => ({ id: b.id, name: b.name, location: b.location || '', groupId: g.id, groupName: g.name }));
}

// --- Mutating API: add / remove custom groups & bars ---

// Add a new group (persisted). Returns the new group object.
function addGroup(name) {
    if (!name || String(name).trim() === '') throw new Error('Group name required');
    const custom = _getCustomGroups();
    const newGroup = {
        id: _generateId(),
        name: String(name).trim(),
        bars: []
    };
    custom.push(newGroup);
    _saveCustomGroups(custom);
    return newGroup;
}

// Add a new bar under an existing groupId (persisted).
// Works for both static and custom groups (without mutating the static array).
function addBarToGroup(groupId, barName, location = '') {
    if (!groupId) throw new Error('Group id required to add bar');
    if (!barName || String(barName).trim() === '') throw new Error('Bar name required');
    const gid = Number(groupId);

    // Try custom groups first
    const custom = _getCustomGroups();
    for (let i = 0; i < custom.length; i++) {
        if (Number(custom[i].id) === gid) {
            const newBar = { id: _generateId(), name: String(barName).trim(), location: String(location || '').trim() };
            custom[i].bars = custom[i].bars || [];
            custom[i].bars.push(newBar);
            _saveCustomGroups(custom);
            return newBar;
        }
    }

    // If it's a static group, create/update a custom “overlay” entry with same id/name
    const staticGroup = Groups.find(g => Number(g.id) === gid);
    const customClone = custom.slice();
    if (staticGroup) {
        let cg = customClone.find(x => Number(x.id) === gid);
        if (!cg) {
            cg = { id: gid, name: staticGroup.name, bars: [] };
            customClone.push(cg);
        }
        const newBar = { id: _generateId(), name: String(barName).trim(), location: String(location || '').trim() };
        cg.bars.push(newBar);
        _saveCustomGroups(customClone);
        return newBar;
    }

    throw new Error('Group not found');
}

// Optional removers (custom only)
function removeCustomGroup(groupId) {
    const gid = Number(groupId);
    let custom = _getCustomGroups();
    const beforeLen = custom.length;
    custom = custom.filter(c => Number(c.id) !== gid);
    _saveCustomGroups(custom);
    return custom.length !== beforeLen;
}

function removeCustomBar(barId) {
    const bid = Number(barId);
    const custom = _getCustomGroups();
    let changed = false;
    const newCustom = custom.map(group => {
        const bars = (group.bars || []).filter(b => Number(b.id) !== bid);
        if (bars.length !== (group.bars || []).length) changed = true;
        return Object.assign({}, group, { bars });
    });
    if (changed) _saveCustomGroups(newCustom);
    return changed;
}

// Dev helper
function clearCustomGroups() {
    try {
        localStorage.removeItem(CUSTOM_GROUPS_KEY);
        return true;
    } catch (e) {
        console.error('Failed clearing custom groups', e);
        return false;
    }
}

// Export to window for optional direct use
window.GroupsAPI = {
    getAllGroups,
    getAllBars,
    getGroupById,
    getBarById,
    getBarsByGroupId,
    addGroup,
    addBarToGroup,
    removeCustomGroup,
    removeCustomBar,
    clearCustomGroups
};
