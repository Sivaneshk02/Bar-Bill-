// Fixed items data with images and order

const Items = [
    {
        id: 1,
        name: 'Empty beer bottles',
        imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRMpBeTv-jwlsNAkDWpf5tGjohykh0jrpDrzQ&s',
        order: 1
    },
    {
        id: 2,
        name: 'Mini beer bottles',
        imageUrl: 'https://antiquitywhisky.in/wp-content/uploads/2025/01/Breezer-Alcohol-price-in-india.png',
        order: 2
    },
    {
        id: 3,
        name: 'White glass bottle',
        imageUrl: 'https://5.imimg.com/data5/SELLER/Default/2020/12/PK/LQ/FZ/2574056/whisky-glass-bottles-500x500.jpg',
        order: 3
    },
    {
        id: 4,
        name: 'Plastics',
        imageUrl: 'https://source.roboflow.com/vi8zLObCUefFyJIVrjyEuaTQ8XJ2/0YvfKcv5VdzeEjQKfwm7/original.jpg',
        order: 4
    },
    {
        id: 5,
        name: 'Cardboard boxes',
        imageUrl: 'https://cpimg.tistatic.com/5299552/b/4/box-for-beverages.jpg',
        order: 5
    },
    {
        id: 6,
        name: 'Tin beer can',
        imageUrl: 'https://cdn.shopify.com/s/files/1/0353/9510/9003/files/IMG_3273_600x600.heic?v=1722832313',
        order: 6
    },
    {
        id: 7,
        name: 'Kingfisher beer bottle',
        imageUrl: 'https://i.pinimg.com/736x/4d/b5/66/4db56699f6ccb8e5a08a54dfa586b26b.jpg',
        order: 7
    },
    {
        id: 8,
        name: '5000 beer',
        imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ-grlM6TKUatNd1CgV-9MM0YX1kxp6UdCqoA&s',
        order: 8
    },
    {
        id: 9,
        name: 'Tuborg beer bottle',
        imageUrl: 'https://mansionz.in/cdn/shop/files/TUBORGSTRONGBEER.jpg?v=1715692447',
        order: 9
    }
];

// Get item by ID
function getItemById(id) {
    return Items.find(item => item.id === id);
}

// Get all items sorted by order
function getAllItems() {
    return Items.sort((a, b) => a.order - b.order);
}

