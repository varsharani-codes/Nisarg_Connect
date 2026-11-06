// NisargConnect EcoVibes Dataset
// Vertical 9:16 short environmental video experiences showcasing Pune and Maharashtra conservation initiatives.
// Includes verified local/CDN video streams with high-resolution poster fallbacks and audio metadata.

export const REEL_CATEGORIES = [
  'For You',
  'Nature',
  'Tree Plantation',
  'River Cleanup',
  'Wildlife',
  'Recycling',
  'Sustainable Living',
  'Climate Action'
];

export const INITIAL_REELS = [
  {
    id: 'reel-1',
    isSample: true,
    author: {
      id: 'author-1',
      name: 'Aarya Deshmukh',
      username: '@aarya_green',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      isFollowing: false,
      badge: 'Forest Guardian'
    },
    videoUrl: '/videos/eco-plant-grow.mp4',
    fallbackUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    poster: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1080&auto=format&fit=crop&q=80',
    caption: 'Planting 100 indigenous saplings along Vetal Tekdi! Watch the soil moisture preparation technique that guarantees 90%+ survival. 🌱🌳 #वृक्षसंवर्धन #VetalTekdi #GreenPune #EcoVibes',
    location: 'Vetal Tekdi, Pune',
    category: 'Tree Plantation',
    likes: 842,
    isLiked: false,
    commentsCount: 96,
    shares: 148,
    saves: 215,
    isSaved: false,
    audioTitle: 'Original Audio • Vetal Tekdi Dawn Chorus',
    duration: 22,
    tags: ['#वृक्षसंवर्धन', '#VetalTekdi', '#GreenPune', '#EcoVibes'],
    comments: [
      {
        id: 'rc-1',
        author: { name: 'Rohan Shinde', username: '@rohan_saves', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
        content: 'The drip boundary you built is textbook quality! Joining next Saturday.',
        createdAt: '2 hours ago',
        likes: 18
      },
      {
        id: 'rc-2',
        author: { name: 'Dr. Snehal Joshi', username: '@snehal_wildlife', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80' },
        content: 'Ficus benghalensis will invite dozens of fig-eating birds in 3 years!',
        createdAt: '4 hours ago',
        likes: 24
      }
    ]
  },
  {
    id: 'reel-2',
    isSample: true,
    author: {
      id: 'author-2',
      name: 'Rohan Shinde',
      username: '@rohan_saves',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      isFollowing: true,
      badge: 'River Protector'
    },
    videoUrl: '/videos/eco-river-stream.webm',
    fallbackUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5f/Autumn_stream_in_West_Virginia.webm',
    poster: 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=1080&auto=format&fit=crop&q=80',
    caption: 'Mula-Mutha River cleanup: 180 kg of single-use plastic bottles cleared by 40 warriors before reaching the downstream bird sanctuary! 🌊💪 #CleanMulaMutha #SaveOurRivers #PlasticFreeIndia #EcoVibes',
    location: 'Bund Garden, Pune',
    category: 'River Cleanup',
    likes: 1250,
    isLiked: false,
    commentsCount: 142,
    shares: 310,
    saves: 180,
    isSaved: false,
    audioTitle: 'Mula-Mutha Stream Waves • Live Audio',
    duration: 28,
    tags: ['#CleanMulaMutha', '#SaveOurRivers', '#PlasticFreeIndia'],
    comments: [
      {
        id: 'rc-3',
        author: { name: 'Kavita Joshi', username: '@kavita_eco', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80' },
        content: 'Thank you for defending our water bodies. Truly inspiring work!',
        createdAt: '1 hour ago',
        likes: 35
      }
    ]
  },
  {
    id: 'reel-3',
    isSample: true,
    author: {
      id: 'author-3',
      name: 'Dr. Snehal Joshi',
      username: '@snehal_wildlife',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      isFollowing: false,
      badge: 'Wildlife Naturalist'
    },
    videoUrl: '/videos/eco-wildlife-birds.webm',
    fallbackUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/a6/Prothonotary_Warbler_%2827016599376%29.webm',
    poster: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?w=1080&auto=format&fit=crop&q=80',
    caption: 'Rare footage of the Malabar Pied Hornbill nesting high in the Sahyadri rainforest canopy near Tamhini Ghat. Preserving old-growth trees saves breeding hollows! 🪶🍃 #WesternGhats #WildlifeConservation #Sahyadri #Tamhini',
    location: 'Tamhini Ghat, Western Ghats',
    category: 'Wildlife',
    likes: 1890,
    isLiked: false,
    commentsCount: 205,
    shares: 420,
    saves: 360,
    isSaved: false,
    audioTitle: 'Rainforest Canopy Wind & Avian Calls',
    duration: 35,
    tags: ['#WesternGhats', '#WildlifeConservation', '#Sahyadri'],
    comments: [
      {
        id: 'rc-4',
        author: { name: 'Nikhil Gokhale', username: '@nikhil_clicks', avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80' },
        content: 'Breathtaking capture Doctor! What focal length did you use to keep safe distance?',
        createdAt: '3 hours ago',
        likes: 14
      }
    ]
  },
  {
    id: 'reel-4',
    isSample: true,
    author: {
      id: 'author-4',
      name: 'Pooja Hegde',
      username: '@pooja_compost',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
      isFollowing: false,
      badge: 'Compost Master'
    },
    videoUrl: '/videos/eco-nature-meadow.mp4',
    fallbackUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    poster: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=1080&auto=format&fit=crop&q=80',
    caption: 'How to turn your kitchen scraps into odor-free black gold compost in 3 simple steps! Save 40 kg of greenhouse methane every single month. 🥬🪱 #CompostingPune #ZeroWaste #KitchenGarden #Kothrud',
    location: 'Kothrud, Pune',
    category: 'Recycling',
    likes: 970,
    isLiked: false,
    commentsCount: 88,
    shares: 210,
    saves: 450,
    isSaved: false,
    audioTitle: 'Lofi Green Beats • Eco Living',
    duration: 18,
    tags: ['#CompostingPune', '#ZeroWaste', '#KitchenGarden'],
    comments: [
      {
        id: 'rc-5',
        author: { name: 'Tanvi Bhosale', username: '@tanvi_harvest', avatar: 'https://images.unsplash.com/photo-1534751516642-a171ed292022?w=150&auto=format&fit=crop&q=80' },
        content: 'The dry leaf to wet waste ratio (2:1) is the game changer!',
        createdAt: '5 hours ago',
        likes: 9
      }
    ]
  },
  {
    id: 'reel-5',
    isSample: true,
    author: {
      id: 'author-5',
      name: 'Arjun Patil',
      username: '@arjun_eco',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
      isFollowing: false,
      badge: 'Clean Energy Pioneer'
    },
    videoUrl: '/videos/eco-sample-360.mp4',
    fallbackUrl: 'https://filesamples.com/samples/video/mp4/sample_640x360.mp4',
    poster: 'https://images.unsplash.com/photo-1509391366360-1f9509e92eff?w=1080&auto=format&fit=crop&q=80',
    caption: 'Watch a 15kW rooftop solar installation come to life in Baner! ☀️ Net-metering setup cuts society common bills from ₹22,000 to ₹1,400/month while offsetting 18 tons of carbon. #SolarPune #CleanEnergy #ClimateActionNow',
    location: 'Baner, Pune',
    category: 'Climate Action',
    likes: 1430,
    isLiked: false,
    commentsCount: 112,
    shares: 275,
    saves: 320,
    isSaved: false,
    audioTitle: 'Original Audio • Solar Inverter Hum & Sun',
    duration: 25,
    tags: ['#SolarPune', '#CleanEnergy', '#ClimateActionNow'],
    comments: [
      {
        id: 'rc-6',
        author: { name: 'Aditya Ranade', username: '@aditya_pedals', avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80' },
        content: 'Did your society apply for the PM Surya Ghar Muft Bijli Yojana subsidy?',
        createdAt: '6 hours ago',
        likes: 21
      }
    ]
  },
  {
    id: 'reel-6',
    isSample: true,
    author: {
      id: 'author-6',
      name: 'Aditya Ranade',
      username: '@aditya_pedals',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
      isFollowing: false,
      badge: 'Green Commuter'
    },
    videoUrl: '/videos/eco-green-lifestyle.mp4',
    fallbackUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/friday.mp4',
    poster: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=1080&auto=format&fit=crop&q=80',
    caption: 'Pedaling through Pune’s tree-canopied University Road at 7 AM! 🚲 Zero fuel, zero emissions, 100% endorphins. Say yes to non-motorized transport. #CyclePune #PedalPower #CleanAir #GreenCommute',
    location: 'Savitribai Phule Pune University, Pune',
    category: 'Sustainable Living',
    likes: 760,
    isLiked: false,
    commentsCount: 54,
    shares: 115,
    saves: 95,
    isSaved: false,
    audioTitle: 'Morning Breeze & Bicycle Bell • SPPU',
    duration: 16,
    tags: ['#CyclePune', '#PedalPower', '#CleanAir'],
    comments: [
      {
        id: 'rc-7',
        author: { name: 'Swati Kulkarni', username: '@swati_earth', avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80' },
        content: 'That university road canopy is one of Pune’s finest heritage avenues!',
        createdAt: '2 hours ago',
        likes: 11
      }
    ]
  },
  {
    id: 'reel-7',
    isSample: true,
    author: {
      id: 'author-7',
      name: 'Nikhil Gokhale',
      username: '@nikhil_clicks',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
      isFollowing: false,
      badge: 'Nature Lens'
    },
    videoUrl: '/videos/eco-ocean-waves.mp4',
    fallbackUrl: 'https://filesamples.com/samples/video/mp4/sample_960x400_ocean_with_audio.mp4',
    poster: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?w=1080&auto=format&fit=crop&q=80',
    caption: 'Pashan Lake at sunrise: watch migratory birds landing together across the misty water surface. Wetlands are nature’s kidney. Protect Pashan! 🌅🦆 #PashanLake #Wetlands #Birdwatching #PuneNature',
    location: 'Pashan Lake Wetland, Pune',
    category: 'Nature',
    likes: 1120,
    isLiked: false,
    commentsCount: 94,
    shares: 260,
    saves: 290,
    isSaved: false,
    audioTitle: 'Pashan Wetland Dawn Ambience',
    duration: 26,
    tags: ['#PashanLake', '#Wetlands', '#Birdwatching'],
    comments: [
      {
        id: 'rc-8',
        author: { name: 'Aarya Deshmukh', username: '@aarya_green', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
        content: 'Magical moment! Let us organize a lake perimeter cleanup before summer.',
        createdAt: '30 mins ago',
        likes: 15
      }
    ]
  }
];
