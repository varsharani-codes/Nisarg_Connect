// NisargConnect Environmental Demonstration Posts Dataset
// High-impact sample posts showcasing Pune & Maharashtra eco-actions.
// Tagged with isDemo: true so the application clearly identifies demonstration content.

export const DEMO_POSTS = [
  {
    id: 'demo-p1',
    author: {
      id: 'demo-user-1',
      name: 'Aarya Deshmukh',
      username: '@aarya_green',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1840,
      badge: 'Forest Guardian'
    },
    location: 'Vetal Tekdi, Pune',
    category: 'Tree Plantation',
    content: 'Planted 25 indigenous neem and banyan saplings along the western slope of Vetal Tekdi with our weekend youth circle! 🌳 Soil moisture and drip barriers set up to ensure 90%+ survival during the upcoming summer months. Every sapling matters! #वृक्षसंवर्धन #VetalTekdi #GreenPune #UrbanForestry',
    image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=1080&auto=format&fit=crop&q=80',
    likes: 142,
    comments: 24,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    commentsList: [
      {
        id: 'c-demo-1',
        author: { name: 'Kavita Joshi', username: '@kavita_eco', avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80' },
        content: 'Incredible initiative! Were these saplings geotagged on NisargConnect?',
        createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
        likes: 6
      },
      {
        id: 'c-demo-2',
        author: { name: 'Rohan Shinde', username: '@rohan_saves', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
        content: 'I will join next Sunday! Bringing 10 compost bags for the root bases.',
        createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        likes: 3
      }
    ]
  },
  {
    id: 'demo-p2',
    author: {
      id: 'demo-user-2',
      name: 'Rohan Shinde',
      username: '@rohan_saves',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 2180,
      badge: 'River Protector'
    },
    location: 'Mula-Mutha Riverbank, Bund Garden, Pune',
    category: 'Water Conservation',
    content: 'Day 4 of our Mula-Mutha riverbank clean-up drive. Together with 40 volunteers, we collected over 180 kg of plastic bottles and thermocol waste before it reached downstream wetlands. 🌊 Let us revive our rivers! #CleanMulaMutha #SavePuneRivers #WaterIsLife #NisargSankalp',
    image: 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=1080&auto=format&fit=crop&q=80',
    likes: 318,
    comments: 42,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    commentsList: [
      {
        id: 'c-demo-3',
        author: { name: 'Sameer Kulkarni', username: '@sam_green', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
        content: 'Kudos to the team! Are the plastics sent to the PCMC recycling plant?',
        createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
        likes: 12
      }
    ]
  },
  {
    id: 'demo-p3',
    author: {
      id: 'demo-user-3',
      name: 'Meera Kulkarni',
      username: '@meera_nature',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1940,
      badge: 'Zero Waste Guide'
    },
    location: 'FC Road, Pune',
    category: 'Plastic Pollution',
    content: 'Switched to zero-waste grocery shopping 6 months ago today! Carrying cloth bags, stainless steel tins, and beeswax wraps to the Mandai market. Saved over 400 single-use polythene bags so far. Small daily choices multiply! 🛍️✨ #PlasticFreePune #ZeroWasteIndia #SustainableLiving #EcoHabits',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1080&auto=format&fit=crop&q=80',
    likes: 275,
    comments: 19,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p4',
    author: {
      id: 'demo-user-4',
      name: 'Arjun Patil',
      username: '@arjun_eco',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1750,
      badge: 'Clean Energy Pioneer'
    },
    location: 'Baner, Pune',
    category: 'Renewable Energy',
    content: 'Our housing society in Baner just completed its 15 kW grid-tied rooftop solar installation! ☀️ Estimated to offset 18 tonnes of carbon emissions every year and cut common electricity bills by 70%. The future of Pune is solar! #SolarPune #CleanEnergy #RenewableEnergy #BanerGreen',
    image: 'https://images.unsplash.com/photo-1509391366360-1f9509e92eff?w=1080&auto=format&fit=crop&q=80',
    likes: 420,
    comments: 38,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p5',
    author: {
      id: 'demo-user-5',
      name: 'Dr. Snehal Joshi',
      username: '@snehal_wildlife',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 2450,
      badge: 'Wildlife Naturalist'
    },
    location: 'Sinhagad Valley, Pune',
    category: 'Wildlife Protection',
    content: 'Spotted this stunning Indian Paradise Flycatcher (Dhudhraj) during our morning biodiversity survey in Sinhagad Valley! 🐦 The Western Ghats buffer around Pune is home to over 220 avian species. Protecting our green valleys preserves their nesting habitats. #Sinhagad #Birdwatching #WesternGhats #BiodiversityPune',
    image: 'https://images.unsplash.com/photo-1452570053594-1b985d6ea890?w=1080&auto=format&fit=crop&q=80',
    likes: 580,
    comments: 63,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p6',
    author: {
      id: 'demo-user-6',
      name: 'Aditya Ranade',
      username: '@aditya_pedals',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1320,
      badge: 'Green Commuter'
    },
    location: 'JM Road to Hinjawadi, Pune',
    category: 'Climate Change',
    content: 'Completed 100 days of bicycle and Pune Metro commute to Hinjawadi IT Park! 🚲🚇 Saved an estimated 240 kg of CO2, avoided peak hour traffic, and gained 45 mins of daily reading time. If you work in tech, give sustainable commute a try this week! #CycleToWork #PuneMetro #GreenCommute #CleanAirPune',
    image: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=1080&auto=format&fit=crop&q=80',
    likes: 310,
    comments: 29,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p7',
    author: {
      id: 'demo-user-7',
      name: 'Pooja Hegde',
      username: '@pooja_compost',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1610,
      badge: 'Compost Master'
    },
    location: 'Kothrud, Pune',
    category: 'Waste Management',
    content: 'Turned 120 kg of wet kitchen waste into black gold organic compost! 🌱 Our aerobic composting bins in Kothrud have kept our apartment 100% wet-waste neutral for 2 straight years. Healthy soil, zero landfill burden. #CompostingPune #WetWasteSegregation #UrbanFarming #KothrudGreen',
    image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=1080&auto=format&fit=crop&q=80',
    likes: 215,
    comments: 18,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p8',
    author: {
      id: 'demo-user-8',
      name: 'Tanvi Bhosale',
      username: '@tanvi_harvest',
      avatar: 'https://images.unsplash.com/photo-1534751516642-a171ed292022?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1470,
      badge: 'Urban Harvester'
    },
    location: 'Aundh, Pune',
    category: 'Eco Tips',
    content: 'First tomato and methi harvest from our 200 sq.ft terrace garden! 🍅 In Maharashtra urban spaces, container gardening with cocopeat and native neem spray produces pesticide-free food right on your roof. Fresh, crisp, and sustainable. #TerraceGarden #OrganicPune #HomeGrown #Aundh',
    image: 'https://images.unsplash.com/photo-1592417817098-8f3d69109853?w=1080&auto=format&fit=crop&q=80',
    likes: 388,
    comments: 31,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p9',
    author: {
      id: 'demo-user-9',
      name: 'Nikhil Gokhale',
      username: '@nikhil_clicks',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1190,
      badge: 'Nature Lens'
    },
    location: 'Pashan Lake, Pune',
    category: 'Nature Photography',
    content: 'Dawn silence over Pashan Lake. Migratory waterfowl have arrived for the winter season! 🌅 Capturing these pristine wetland moments reminds us why we must stop encroachments and sewage discharge into this vital natural habitat. #PashanLake #WetlandsConservation #PuneBirders #NaturePhotography',
    image: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?w=1080&auto=format&fit=crop&q=80',
    likes: 540,
    comments: 47,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 34).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p10',
    author: {
      id: 'demo-user-10',
      name: 'Suresh More',
      username: '@suresh_water',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 2310,
      badge: 'Aqua Champion'
    },
    location: 'Pimpri-Chinchwad, PCMC',
    category: 'Water Conservation',
    content: 'Installed groundwater recharge pits connected to our school roof catchment in PCMC. With Pune’s monsoon patterns shifting, harvesting every drop into the local unconfined aquifer helps recharge borewells and prevents street waterlogging! 💧🌧️ #RainwaterHarvesting #PCMCGreen #GroundwaterRecharge #NisargConnect',
    image: 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?w=1080&auto=format&fit=crop&q=80',
    likes: 295,
    comments: 26,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 40).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p11',
    author: {
      id: 'demo-user-11',
      name: 'Priyanka Jadhav',
      username: '@priyanka_seeds',
      avatar: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1690,
      badge: 'Seed Sower'
    },
    location: 'Taljai Hills, Pune',
    category: 'Tree Plantation',
    content: 'Rolled and distributed 1,200 native seed balls (Karanja, Khair, and Palash) with our college NSS volunteers across Taljai Hill forest patches. Clay and compost casing protects the seeds from birds until monsoon showers trigger germination. 🌰🌱 #SeedBalls #Taljai #NativeFlora #GreenCoverPune',
    image: 'https://images.unsplash.com/photo-1588880331179-bc9b93a8cb5e?w=1080&auto=format&fit=crop&q=80',
    likes: 412,
    comments: 34,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 46).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p12',
    author: {
      id: 'demo-user-12',
      name: 'Vikas Mane',
      username: '@vikas_recycle',
      avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1540,
      badge: 'Recycling Hero'
    },
    location: 'Hadapsar, Pune',
    category: 'Waste Management',
    content: 'Organized our neighbourhood e-waste drop-off drive today in Hadapsar! Collected 240 kg of old batteries, dead cables, and discarded laptops for certified R2-compliant e-waste recycling. Toxic heavy metals safely kept away from soil and rivers! 🔋💻 #EWasteManagement #RecycleRight #PuneCleanDrive',
    image: 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=1080&auto=format&fit=crop&q=80',
    likes: 260,
    comments: 21,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p13',
    author: {
      id: 'demo-user-13',
      name: 'Swati Kulkarni',
      username: '@swati_earth',
      avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1880,
      badge: 'Eco Educator'
    },
    location: 'SP College, Tilak Road, Pune',
    category: 'General',
    content: 'Conducted a youth climate literacy workshop with 150 college students today. Discussed urban heat island effects in Pune, local water budgets, and how student communities can audit and green their campuses. The enthusiasm of the next generation is inspiring! 🌍🎓 #ClimateActionNow #YouthForClimate #PuneStudents #GreenCampus',
    image: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1080&auto=format&fit=crop&q=80',
    likes: 345,
    comments: 28,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 58).toISOString(),
    commentsList: []
  },
  {
    id: 'demo-p14',
    author: {
      id: 'demo-user-14',
      name: 'Gaurav Salunke',
      username: '@gaurav_airsense',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
      ecoPoints: 1720,
      badge: 'Clean Air Sentinel'
    },
    location: 'Law College Road, Pune',
    category: 'Climate Change',
    content: 'Morning AQI sensor check shows 48 (Good) near the tree canopy of Law College Road versus 162 (Moderate-Poor) near congested highway intersections. Urban trees are not just beautification—they are our living, breathing air purifiers! Let us protect every single mature tree. 🍃🌿 #CleanAirPune #PuneAQI #SaveOurCanopy #TreeCensus',
    image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1080&auto=format&fit=crop&q=80',
    likes: 472,
    comments: 39,
    isLiked: false,
    isSaved: false,
    isDemo: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 64).toISOString(),
    commentsList: []
  }
];

