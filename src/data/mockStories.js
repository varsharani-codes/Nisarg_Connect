/**
 * NisargConnect: Initial Community Stories
 *
 * Instagram-inspired 24-hour visual environmental updates from active community champions
 * and the Nisarg Pulse environmental telemetry system.
 */

export const INITIAL_STORIES = [
  {
    id: 'story-aarya',
    userId: 'u-aarya',
    userName: 'Aarya',
    userUsername: '@aarya_green',
    userAvatar: 'https://ui-avatars.com/api/?name=Aarya&background=059669&color=fff',
    location: 'Pashan Hill, Pune',
    category: '🌳 Reforestation',
    imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=900&q=85',
    caption: 'Planting 50 indigenous neem & banyan saplings with the weekend community brigade! 🌱🌿 Every tree counts.',
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    hasUnseen: true
  },
  {
    id: 'story-pulse',
    userId: 'pulse-official',
    userName: 'Nisarg Pulse',
    userUsername: '@nisarg_pulse',
    userAvatar: 'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=200&q=80',
    location: 'Pune & PCMC Telemetry',
    category: '🍃 Clean Air Dispatch',
    imageUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&q=85',
    caption: 'Good morning Pune! Morning AQI in PCMC is Moderate (78). Best window for active commute & cycling: before 9 AM! 🚴☀️',
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    hasUnseen: true
  },
  {
    id: 'story-rohan',
    userId: 'u-rohan',
    userName: 'Rohan',
    userUsername: '@rohan_saves',
    userAvatar: 'https://ui-avatars.com/api/?name=Rohan&background=2563eb&color=fff',
    location: 'Kothrud, Pune',
    category: '⚡ Solar Energy',
    imageUrl: 'https://images.unsplash.com/photo-1509391366360-1f9509e92eff?w=900&q=85',
    caption: 'Balcony micro-solar system generated 2.4 kWh today! Zero-emission coffee brewing achieved ☕🔋',
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    hasUnseen: true
  },
  {
    id: 'story-meera',
    userId: 'u-meera',
    userName: 'Meera',
    userUsername: '@meera_nature',
    userAvatar: 'https://ui-avatars.com/api/?name=Meera&background=db2777&color=fff',
    location: 'Pavana River, PCMC',
    category: '💧 Water Conservation',
    imageUrl: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900&q=85',
    caption: 'Riverbank cleanup crew collected 8 bags of single-use plastic waste before monsoon runoff! 🌊🧤 Proud of everyone.',
    createdAt: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
    hasUnseen: true
  },
  {
    id: 'story-arjun',
    userId: 'u-arjun',
    userName: 'Arjun',
    userUsername: '@arjun_eco',
    userAvatar: 'https://ui-avatars.com/api/?name=Arjun&background=eab308&color=fff',
    location: 'Shivajinagar, Pune',
    category: '🚌 Green Transit',
    imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=900&q=85',
    caption: 'Day 5 of the public transit habit challenge! Metro commute saved 4.2 kg CO₂ this week 🚇🌱 Let us make public transit cool again!',
    createdAt: new Date(Date.now() - 1000 * 60 * 420).toISOString(),
    hasUnseen: true
  }
];

