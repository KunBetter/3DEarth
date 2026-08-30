// Planet data — orbital parameters based on real-world proportions.
// Speeds scaled for visual clarity; orbital periods relative to Earth=1.
// rotationSpeed: *visual* self-rotation rate in 2×rad per simulation year
// (deliberately NOT real day length — a real 365 rev/year would blur into
// nothing on screen). Time advances at 1 sim year = 60 real seconds at 1x.

export const PLANETS = [
  {
    id: 'mercury',  name: '水星', nameEn: 'Mercury',
    color: '#b5b5b5', hex: 0xb5b5b5,
    size: 0.35, distance: 6,  orbitalPeriod: 0.24, rotationSpeed: 1.02,
    tilt: 0.03,
    ecc: 0.206, inclination: 7.0, perihelion: 0, meanAnomaly0: 20,
    ring: false, moons: [],
    fact: '水星是太阳系中最小的行星，也是离太阳最近的行星。它几乎没有大气层，白天温度可达430°C，夜晚却降到-180°C！',
    diameter: '4,879 km', sunDist: '5,790万 km', day: '58.6 地球日', year: '88 地球日',
  },
  {
    id: 'venus',    name: '金星', nameEn: 'Venus',
    color: '#e8cda0', hex: 0xe8cda0,
    size: 0.90, distance: 10, orbitalPeriod: 0.62, rotationSpeed: 0.24,
    tilt: 177.4,
    ecc: 0.007, inclination: 3.4, perihelion: 30, meanAnomaly0: 60,
    ring: false, moons: [],
    fact: '金星是太阳系中最亮的行星，也是地球的"姊妹星"。它的自转方向与大多数行星相反，太阳从西边升起！',
    diameter: '12,104 km', sunDist: '1.08亿 km', day: '243 地球日', year: '225 地球日',
  },
  {
    id: 'earth',    name: '地球', nameEn: 'Earth',
    color: '#4da6ff', hex: 0x4da6ff,
    size: 0.95, distance: 14, orbitalPeriod: 1.0, rotationSpeed: 60.0,
    tilt: 23.44,
    ecc: 0.017, inclination: 0.0, perihelion: 100, meanAnomaly0: 0,
    ring: false, moons: [
      { name: '月球', color: '#cccccc', size: 0.25, distance: 2.2, period: 0.075, inclination: 5.1 }
    ],
    fact: '地球是太阳系中唯一已知存在生命的行星。它有液态水和适宜的大气层，是我们的家园！🌍',
    diameter: '12,742 km', sunDist: '1.496亿 km', day: '24 小时', year: '365 天',
  },
  {
    id: 'mars',     name: '火星', nameEn: 'Mars',
    color: '#c1440e', hex: 0xc1440e,
    size: 0.50, distance: 18, orbitalPeriod: 1.88, rotationSpeed: 58.2,
    tilt: 25.19,
    ecc: 0.093, inclination: 1.9, perihelion: 140, meanAnomaly0: 120,
    ring: false, moons: [],
    fact: '火星被称为"红色星球"，因为它表面的氧化铁（铁锈）使土壤呈红色。科学家认为火星曾经有液态水流动！',
    diameter: '6,779 km', sunDist: '2.279亿 km', day: '24.6 小时', year: '687 地球日',
  },
  {
    id: 'jupiter',  name: '木星', nameEn: 'Jupiter',
    color: '#d8a27a', hex: 0xd8a27a,
    size: 2.3, distance: 26, orbitalPeriod: 11.86, rotationSpeed: 144.0,
    tilt: 3.13,
    ecc: 0.049, inclination: 1.3, perihelion: 200, meanAnomaly0: 200,
    ring: false, moons: [],
    fact: '木星是太阳系中最大的行星，质量是其他所有行星总和的2.5倍！著名的大红斑是一个持续了至少350年的超级风暴。',
    diameter: '139,820 km', sunDist: '7.785亿 km', day: '9.9 小时', year: '11.9 地球年',
  },
  {
    id: 'saturn',   name: '土星', nameEn: 'Saturn',
    color: '#f0d8a0', hex: 0xf0d8a0,
    size: 1.9, distance: 34, orbitalPeriod: 29.46, rotationSpeed: 132.0,
    tilt: 26.73,
    ecc: 0.057, inclination: 2.5, perihelion: 250, meanAnomaly0: 300,
    ring: true, moons: [],
    fact: '土星以其壮观的环系统闻名，由数十亿冰粒和岩石碎片组成。土星的密度比水还低——如果能找到足够大的水池，它会浮起来！',
    diameter: '116,460 km', sunDist: '14.34亿 km', day: '10.7 小时', year: '29.5 地球年',
  },
  {
    id: 'uranus',   name: '天王星', nameEn: 'Uranus',
    color: '#7ec8e3', hex: 0x7ec8e3,
    size: 1.55, distance: 42, orbitalPeriod: 84.01, rotationSpeed: 84.0,
    tilt: 97.77,
    ecc: 0.046, inclination: 0.8, perihelion: 300, meanAnomaly0: 80,
    ring: false, moons: [],
    fact: '天王星是太阳系中最"躺平"的行星——它的自转轴倾斜了约98°，几乎是躺着绕太阳公转的！',
    diameter: '50,724 km', sunDist: '28.71亿 km', day: '17.2 小时', year: '84 地球年',
  },
  {
    id: 'neptune',  name: '海王星', nameEn: 'Neptune',
    color: '#4169e1', hex: 0x4169e1,
    size: 1.45, distance: 48, orbitalPeriod: 164.8, rotationSpeed: 78.0,
    tilt: 28.32,
    ecc: 0.010, inclination: 1.8, perihelion: 20, meanAnomaly0: 250,
    ring: false, moons: [],
    fact: '海王星是太阳系中风速最快的行星，风速可达2,100公里/小时！它是通过数学预测而非直接观测发现的第一颗行星。',
    diameter: '49,244 km', sunDist: '45.0亿 km', day: '16.1 小时', year: '164.8 地球年',
  },
  {
    id: 'pluto',    name: '冥王星', nameEn: 'Pluto',
    color: '#cdb38c', hex: 0xcdb38c,
    size: 0.18, distance: 54, orbitalPeriod: 248.1, rotationSpeed: 9.0,
    tilt: 122.53,
    ecc: 0.249, inclination: 17.2, perihelion: 40, meanAnomaly0: 150,
    ring: false, moons: [],
    fact: '冥王星于2006年被重新分类为"矮行星"。它非常小——比月球还小！但它仍然是太阳系家族中备受喜爱的成员。',
    diameter: '2,377 km', sunDist: '59.0亿 km', day: '6.4 地球日', year: '248 地球年',
  },
];

// Which planets have external texture files
export const TEXTURE_MAP = {
  sun:     'textures/sun.jpg',
  mercury: 'textures/mercury.jpg',
  venus:   'textures/venus_atmosphere.jpg',
  earth:   'textures/earth_daymap.jpg',
  mars:    'textures/mars.jpg',
  jupiter: 'textures/jupiter.jpg',
  saturn:  'textures/saturn.jpg',
  uranus:  'textures/uranus.jpg',
  neptune: 'textures/neptune.jpg',
  // pluto: no external texture — always procedural
};

// All planets that have a texture path (used for preloading)
export const TEXTURE_IDS = Object.keys(TEXTURE_MAP);
