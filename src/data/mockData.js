export const INITIAL_USER = {
  id: 'u1',
  name: 'User',
  username: '@eco_warrior',
  avatar: 'https://ui-avatars.com/api/?name=User&background=10b981&color=fff',
  bio: 'Passionate about the environment and sustainable living.',
  ecoPoints: 1520,
  badges: ['🌱 Green Starter', '🌍 Nisarg Champion'],
};

export const INITIAL_TOPICS = [
  { id: 't1', name: '🌳 वृक्षसंवर्धन – Tree Conservation', description: 'Protecting our forests and promoting reforestation.', postCount: 1240, image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=500&q=80' },
  { id: 't2', name: '💧 जलसंवर्धन – Water Conservation', description: 'Tips and campaigns to save our most precious resource.', postCount: 856, image: 'https://images.unsplash.com/photo-1538300342682-ffa5ac1bc76d?w=500&q=80' },
  { id: 't3', name: '♻️ कचरा व्यवस्थापन – Waste Management', description: 'Efforts and ideas to reduce single-use plastics and recycle.', postCount: 632, image: 'https://images.unsplash.com/photo-1537084686270-d67f1ea3f35f?w=500&q=80' },
  { id: 't4', name: '🌍 हवामान बदल – Climate Change', description: 'Discussing the impacts and solutions to global warming.', postCount: 420, image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=500&q=80' },
  { id: 't5', name: '🌱 शाश्वत जीवनशैली – Sustainable Living', description: 'Solar, wind, and the transition to clean energy.', postCount: 935, image: 'https://images.unsplash.com/photo-1509391366360-1f9509e92eff?w=500&q=80' },
  { id: 't6', name: '🐾 वन्यजीव संरक्षण – Wildlife Protection', description: 'Saving endangered species and their habitats.', postCount: 712, image: 'https://images.unsplash.com/photo-1516934812328-9892994d5462?w=500&q=80' }
];

export const INITIAL_POSTS = [
  {
    id: 'p1',
    author: { name: 'Aarya', username: '@aarya_green', avatar: 'https://ui-avatars.com/api/?name=Aarya&background=059669&color=fff' },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    category: '♻️ कचरा व्यवस्थापन – Waste Management',
    content: 'Plastic waste near our local lake is increasing. Our community is organizing a cleanup this Sunday. Let\'s come together for nature! 🌍💚',
    image: 'https://images.unsplash.com/photo-1534489434862-23c2a1290e66?w=800&q=80',
    likes: 124,
    comments: 18,
    isLiked: false,
    isSaved: false
  },
  {
    id: 'p2',
    author: { name: 'Rohan', username: '@rohan_saves', avatar: 'https://ui-avatars.com/api/?name=Rohan&background=2563eb&color=fff' },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    category: '🌱 शाश्वत जीवनशैली – Sustainable Living',
    content: 'Did you know that enough sunlight hits the earth in one hour to power the entire world for a year? The potential for solar energy is limitless. Let\'s keep pushing for clean energy transition!',
    likes: 342,
    comments: 45,
    isLiked: false,
    isSaved: false
  },
  {
    id: 'p3',
    author: { name: 'Meera', username: '@meera_nature', avatar: 'https://ui-avatars.com/api/?name=Meera&background=db2777&color=fff' },
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    category: '🌳 वृक्षसंवर्धन – Tree Conservation',
    content: 'Spent the weekend planting trees with the local community group. We managed to plant over 200 saplings! Every tree makes a difference. 🌳💪 आजची कृती, उद्याचे भविष्य.',
    image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&q=80',
    likes: 560,
    comments: 32,
    isLiked: false,
    isSaved: false
  }
];

export const INITIAL_CAMPAIGNS = [
  { id: 'c1', title: '#BeatPlasticPollution', description: 'Join the global movement to reduce single-use plastic consumption by 50% this month.', participants: 12500, goal: 20000, image: 'https://images.unsplash.com/photo-1621451537084-482c73073a0f?w=600&q=80', isJoined: false },
  { id: 'c2', title: '#PlantForTomorrow', description: 'Commit to planting at least one tree in your local area to help combat climate change.', participants: 8430, goal: 10000, image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&q=80', isJoined: false },
  { id: 'c3', title: '#SaveOurWater', description: 'A 30-day campaign to reduce household water usage by taking shorter showers and fixing leaks.', participants: 5200, goal: 15000, image: 'https://images.unsplash.com/photo-1538300342682-ffa5ac1bc76d?w=600&q=80', isJoined: false },
  { id: 'c4', title: '#CleanOurCity', description: 'Organize or participate in a local cleanup drive this weekend.', participants: 3100, goal: 5000, image: 'https://images.unsplash.com/photo-1537084686270-d67f1ea3f35f?w=600&q=80', isJoined: false },
  { id: 'c5', title: '#ProtectOurTrees', description: 'Raise awareness and funds for local wildlife sanctuaries protecting endangered species.', participants: 9800, goal: 25000, image: 'https://images.unsplash.com/photo-1516934812328-9892994d5462?w=600&q=80', isJoined: false },
];

export const INITIAL_CHALLENGES = [
  { id: 'ch1', title: 'Carry a reusable bottle', difficulty: 'Easy', duration: '7 Days', ecoPoints: 50, progress: 0, target: 7, isCompleted: false, icon: 'Droplets' },
  { id: 'ch2', title: 'Avoid single-use plastic', difficulty: 'Medium', duration: '5 Days', ecoPoints: 100, progress: 0, target: 5, isCompleted: false, icon: 'Ban' },
  { id: 'ch3', title: 'Plant one tree', difficulty: 'Hard', duration: '1 Day', ecoPoints: 200, progress: 0, target: 1, isCompleted: false, icon: 'TreePine' },
  { id: 'ch4', title: 'Use public transport', difficulty: 'Medium', duration: '7 Days', ecoPoints: 150, progress: 0, target: 7, isCompleted: false, icon: 'Bus' },
  { id: 'ch5', title: 'Meatless week', difficulty: 'Hard', duration: '7 Days', ecoPoints: 250, progress: 0, target: 7, isCompleted: false, icon: 'Leaf' },
];

export const LEADERBOARD_DATA = [
  { id: 'l1', name: 'Aarya', points: 2450, avatar: 'https://ui-avatars.com/api/?name=Aarya&background=059669&color=fff' },
  { id: 'l2', name: 'Rohan', points: 2180, avatar: 'https://ui-avatars.com/api/?name=Rohan&background=2563eb&color=fff' },
  { id: 'l3', name: 'Meera', points: 1940, avatar: 'https://ui-avatars.com/api/?name=Meera&background=db2777&color=fff' },
  { id: 'l4', name: 'Arjun', points: 1750, avatar: 'https://ui-avatars.com/api/?name=Arjun&background=eab308&color=fff' },
  { id: 'u1', name: 'User', points: 1520, avatar: 'https://ui-avatars.com/api/?name=User&background=10b981&color=fff' },
];
  
export const ACTION_TYPES = [ { id: 'a1', title: 'Planted a tree', points: 50, icon: 'TreePine', type: 'tree' }, { id: 'a2', title: 'Used public transport', points: 20, icon: 'Bus', type: 'co2' }, { id: 'a3', title: 'Avoided single-use plastic', points: 15, icon: 'Ban', type: 'plastic' }, { id: 'a4', title: 'Saved water', points: 10, icon: 'Droplets', type: 'water' }, { id: 'a5', title: 'Recycled waste', points: 25, icon: 'Recycle', type: 'plastic' }, { id: 'a6', title: 'Cleaned a public area', points: 40, icon: 'Trash2', type: 'action' } ];  
export const INITIAL_ACTIONS = [ { id: 'ea1', actionId: 'a3', date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString() }, { id: 'ea2', actionId: 'a1', date: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString() } ];

export const INITIAL_ISSUES = [
  {
    id: 'iss-1',
    category: 'Air Pollution',
    description: 'Noticeable industrial smoke and dry leaf burning near Bhosari buffer road in the evening hours.',
    location: 'Bhosari Industrial Belt, PCMC',
    neighborhood: 'pcmc-bhosari',
    location_lat: 18.627,
    location_lng: 73.847,
    status: 'Under Review',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    reporter_name: 'Prakash S.',
    image_url: 'https://images.unsplash.com/photo-1611273426858-450d8e3c9fce?w=600&q=80',
    verificationCount: 7,
    isLocalSeed: true
  },
  {
    id: 'iss-2',
    category: 'Garbage Dump',
    description: 'Uncollected single-use plastics and packaging bags accumulating next to the IT Park storm drain.',
    location: 'Hinjewadi Phase 1, Pune',
    neighborhood: 'pune-hinjewadi',
    location_lat: 18.591,
    location_lng: 73.738,
    status: 'Submitted',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    reporter_name: 'Sneha P.',
    image_url: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=600&q=80',
    verificationCount: 4,
    isLocalSeed: true
  },
  {
    id: 'iss-3',
    category: 'Water Pollution',
    description: 'Froth and grey runoff detected along the Pavana River stretch near the pedestrian bridge.',
    location: 'Pimpri Colony, PCMC',
    neighborhood: 'pcmc-central',
    location_lat: 18.629,
    location_lng: 73.801,
    status: 'Under Review',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString(),
    reporter_name: 'Ajit K.',
    image_url: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=600&q=80',
    verificationCount: 12,
    isLocalSeed: true
  },
  {
    id: 'iss-4',
    category: 'Tree Cutting',
    description: 'Unauthorized clearing of road-verge acacia and neem trees near residential avenue.',
    location: 'Nigdi Pradhikaran, PCMC',
    neighborhood: 'pcmc-nigdi',
    location_lat: 18.652,
    location_lng: 73.771,
    status: 'Resolved',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    reporter_name: 'Anand D.',
    image_url: null,
    verificationCount: 19,
    isLocalSeed: true
  },
  {
    id: 'iss-5',
    category: 'Air Pollution',
    description: 'Heavy diesel exhaust and particulate dust buildup at the flyover bottleneck during rush hour.',
    location: 'Shivajinagar Bus Stand Junction, Pune',
    neighborhood: 'pune-shivajinagar',
    location_lat: 18.531,
    location_lng: 73.855,
    status: 'Submitted',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    reporter_name: 'Ritu M.',
    image_url: null,
    verificationCount: 3,
    isLocalSeed: true
  }
];

