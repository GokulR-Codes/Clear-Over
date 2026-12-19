// Pan-India city & Union Territory catalog with real cricket/sports venues.
// Zero runtime dependencies so browser bundles stay lean and CSP-safe.

export type RegionKind = 'state' | 'ut';

export interface GroundEstimate {
  monitor: {
    id: string;
    station: string;
    station_last_reported_utc: string;
    age_min: number;
    km: number;
    provider: { name: string };
    licenses: unknown;
  };
  p50: number;
  intervals: Record<'50' | '80' | '90', [number, number]>;
  p_below: number;
  ess: number;
  calibration_warning: 'LOW_SUPPORT' | 'OUTSIDE_LAG_RANGE' | null;
}

export type GroundComparison = { decision: 'INDETERMINATE'; reason: string } | {
  decision: 'PLAY_GROUND_A' | 'PLAY_GROUND_B' | 'INDETERMINATE';
  at: string;
  issued: string;
  model: string;
  wrapper: string;
  p_a_cleaner: number;
  threshold: number;
  grounds: GroundEstimate[];
  curve: { at: string; probabilities: number[]; warnings: (string | null)[] }[];
  best: { id: string; at: string; probability: number } | null;
};

export interface IndiaVenue {
  id: string;
  name: string;
  lat: number;
  lon: number;
  setting: string;
}

export interface IndiaCity {
  id: string;
  name: string;
  region: string;
  regionKind: RegionKind;
  hasRecordedArchive?: boolean;
  venues: readonly IndiaVenue[];
}

export const INDIA_STATES: readonly string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const INDIA_UNION_TERRITORIES: readonly string[] = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const INDIA_CITIES: readonly IndiaCity[] = [
  // ───────── KARNATAKA (Bengaluru keeps real recorded CPCB/KSPCB archive) ─────────
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    region: 'Karnataka',
    regionKind: 'state',
    hasRecordedArchive: true,
    venues: [
      { id: 'st-johns', name: "St. John's Grounds", lat: 12.9278, lon: 77.6171, setting: 'Hospital campus ground · Silk Board proxy' },
      { id: 'chinnaswamy', name: 'M Chinnaswamy Stadium', lat: 12.9788, lon: 77.5995, setting: 'Central stadium · Hombegowda proxy' },
      { id: 'sarakki', name: 'Sarakki Pitch', lat: 12.9089, lon: 77.5811, setting: 'South Bengaluru park ground · BTM proxy' },
    ],
  },
  {
    id: 'mysuru',
    name: 'Mysuru',
    region: 'Karnataka',
    regionKind: 'state',
    venues: [
      { id: 'mys-gangotri', name: 'SDNR Wadiyar Ground (Gangotri Glades)', lat: 12.3133, lon: 76.6209, setting: 'University cricket ground' },
      { id: 'mys-chamundi', name: 'Chamundi Vihar Stadium', lat: 12.3156, lon: 76.6708, setting: 'Multi-sport stadium' },
      { id: 'mys-manasagangotri', name: 'Manasagangotri Open Nets', lat: 12.3168, lon: 76.6186, setting: 'Open campus maidan' },
    ],
  },
  {
    id: 'mangaluru',
    name: 'Mangaluru',
    region: 'Karnataka',
    regionKind: 'state',
    venues: [
      { id: 'mlr-mangala', name: 'Mangala Stadium', lat: 12.8794, lon: 74.8414, setting: 'Coastal municipal stadium' },
      { id: 'mlr-nehru', name: 'Nehru Maidan', lat: 12.8669, lon: 74.8407, setting: 'Central open maidan' },
      { id: 'mlr-surathkal', name: 'NITK Surathkal Cricket Ground', lat: 13.0108, lon: 74.7943, setting: 'Coastal campus ground' },
    ],
  },
  {
    id: 'hubballi',
    name: 'Hubballi-Dharwad',
    region: 'Karnataka',
    regionKind: 'state',
    venues: [
      { id: 'hbx-ksca', name: 'KSCA Rajnagar Stadium', lat: 15.3694, lon: 75.1187, setting: 'First-class cricket ground' },
      { id: 'hbx-nehru', name: 'Nehru Stadium Hubballi', lat: 15.3496, lon: 75.1387, setting: 'Central town ground' },
      { id: 'hbx-rn', name: 'RN Shetty Stadium Dharwad', lat: 15.4651, lon: 75.0063, setting: 'District multi-sport stadium' },
    ],
  },

  // ───────── UNION TERRITORIES (ALL 8) ─────────
  {
    id: 'new-delhi',
    name: 'New Delhi (NCT)',
    region: 'Delhi',
    regionKind: 'ut',
    venues: [
      { id: 'del-kotla', name: 'Arun Jaitley Stadium (Feroz Shah Kotla)', lat: 28.6379, lon: 77.2432, setting: 'Central city stadium' },
      { id: 'del-palam', name: 'Palam Air Force Ground', lat: 28.5707, lon: 77.1225, setting: 'Southwest open airfield ground' },
      { id: 'del-roshanara', name: 'Roshanara Club Ground', lat: 28.6743, lon: 77.1966, setting: 'North Delhi garden club' },
      { id: 'del-dda-dwarka', name: 'DDA Dwarka Sports Complex', lat: 28.5902, lon: 77.0531, setting: 'West Delhi open sports complex' },
    ],
  },
  {
    id: 'chandigarh',
    name: 'Chandigarh',
    region: 'Chandigarh',
    regionKind: 'ut',
    venues: [
      { id: 'ixc-sec16', name: 'Sector 16 Cricket Stadium', lat: 30.7429, lon: 76.7747, setting: 'Heritage city stadium' },
      { id: 'ixc-pu', name: 'Panjab University Ground', lat: 30.7586, lon: 76.7681, setting: 'University sports field' },
      { id: 'ixc-mullanpur', name: 'Maharaja Yadavindra Stadium (New Chandigarh)', lat: 30.7852, lon: 76.7376, setting: 'Outskirts open stadium' },
    ],
  },
  {
    id: 'puducherry',
    name: 'Puducherry',
    region: 'Puducherry',
    regionKind: 'ut',
    venues: [
      { id: 'pny-siechem', name: 'Siechem Cricket Ground', lat: 11.9818, lon: 79.7764, setting: 'Suburban cricket stadium' },
      { id: 'pny-indira', name: 'Indira Gandhi Sports Complex', lat: 11.9255, lon: 79.8058, setting: 'Coastal town complex' },
      { id: 'pny-pu', name: 'Pondicherry University Ground', lat: 12.0199, lon: 79.8559, setting: 'East coast campus turf' },
    ],
  },
  {
    id: 'srinagar',
    name: 'Srinagar',
    region: 'Jammu and Kashmir',
    regionKind: 'ut',
    venues: [
      { id: 'sxr-sher-i-kashmir', name: 'Sher-i-Kashmir Cricket Stadium', lat: 34.0725, lon: 74.8358, setting: 'Valley riverside stadium' },
      { id: 'sxr-bakshi', name: 'Bakshi Stadium', lat: 34.0695, lon: 74.8037, setting: 'Central municipal stadium' },
      { id: 'sxr-kashmir-univ', name: 'Kashmir University Ground', lat: 34.1292, lon: 74.8371, setting: 'Lakeside campus field' },
    ],
  },
  {
    id: 'jammu',
    name: 'Jammu',
    region: 'Jammu and Kashmir',
    regionKind: 'ut',
    venues: [
      { id: 'ixj-mam', name: 'MA Stadium Jammu', lat: 32.7196, lon: 74.8617, setting: 'Tawi riverfront stadium' },
      { id: 'ixj-ggm', name: 'GGM Science College Ground', lat: 32.7244, lon: 74.8473, setting: 'Open college cricket field' },
      { id: 'ixj-univ', name: 'University of Jammu Ground', lat: 32.7186, lon: 74.8672, setting: 'Campus practice turf' },
    ],
  },
  {
    id: 'leh',
    name: 'Leh',
    region: 'Ladakh',
    regionKind: 'ut',
    venues: [
      { id: 'ixl-open', name: 'Open Stadium Leh', lat: 34.1573, lon: 77.5718, setting: 'High-altitude town stadium' },
      { id: 'ixl-nds', name: 'NDS Memorial Sports Ground', lat: 34.1422, lon: 77.5754, setting: 'High-altitude open ground' },
      { id: 'ixl-choglamsar', name: 'Choglamsar Sports Field', lat: 34.1112, lon: 77.5892, setting: 'Valley riverbed ground' },
    ],
  },
  {
    id: 'port-blair',
    name: 'Sri Vijaya Puram (Port Blair)',
    region: 'Andaman and Nicobar Islands',
    regionKind: 'ut',
    venues: [
      { id: 'ixz-netaji', name: 'Netaji Stadium', lat: 11.6713, lon: 92.7429, setting: 'Island coastal stadium' },
      { id: 'ixz-bhatubasti', name: 'Bhatubasti Play Ground', lat: 11.6238, lon: 92.7247, setting: 'Open island turf' },
      { id: 'ixz-corbyn', name: 'Carbyn Cove Sports Field', lat: 11.6442, lon: 92.7463, setting: 'Sea-breeze open ground' },
    ],
  },
  {
    id: 'daman-silvassa',
    name: 'Daman & Silvassa',
    region: 'Dadra and Nagar Haveli and Daman and Diu',
    regionKind: 'ut',
    venues: [
      { id: 'dnh-swami', name: 'Swami Vivekananda Ground (Silvassa)', lat: 20.2737, lon: 73.0141, setting: 'Town stadium ground' },
      { id: 'dmn-moti', name: 'Moti Daman Fort Ground', lat: 20.3974, lon: 72.8328, setting: 'Coastal open field' },
      { id: 'diu-padma', name: 'Padma Bhushan Ground (Diu)', lat: 20.7144, lon: 70.9874, setting: 'Island coastal maidan' },
    ],
  },
  {
    id: 'kavaratti',
    name: 'Kavaratti',
    region: 'Lakshadweep',
    regionKind: 'ut',
    venues: [
      { id: 'ld-kavaratti', name: 'Kavaratti Stadium Ground', lat: 10.5669, lon: 72.642, setting: 'Coral island coastal turf' },
      { id: 'ld-agatti', name: 'Agatti Sports Field', lat: 10.8588, lon: 72.1942, setting: 'Atoll sea-breeze ground' },
      { id: 'ld-minicoy', name: 'Minicoy Play Ground', lat: 8.2833, lon: 73.05, setting: 'Open island pitch' },
    ],
  },

  // ───────── ANDHRA PRADESH ─────────
  {
    id: 'visakhapatnam',
    name: 'Visakhapatnam',
    region: 'Andhra Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'vtz-aca-vdca', name: 'ACA-VDCA Stadium (PM Palem)', lat: 17.7975, lon: 83.3522, setting: 'Coastal international stadium' },
      { id: 'vtz-au', name: 'Andhra University Ground', lat: 17.7289, lon: 83.3216, setting: 'University hillside field' },
      { id: 'vtz-steel', name: 'Ukku Stadium (Vizag Steel)', lat: 17.6388, lon: 83.1715, setting: 'Industrial township turf' },
    ],
  },
  {
    id: 'vijayawada',
    name: 'Vijayawada & Amaravati',
    region: 'Andhra Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'vga-igmc', name: 'Indira Gandhi Municipal Stadium', lat: 16.5067, lon: 80.6305, setting: 'Central city stadium' },
      { id: 'vga-mulapadu', name: 'ACA Mulapadu Cricket Ground', lat: 16.5973, lon: 80.4912, setting: 'Riverbank open ground' },
      { id: 'vga-mangalagiri', name: 'ACA Mangalagiri Stadium', lat: 16.4326, lon: 80.5681, setting: 'Suburban turf arena' },
    ],
  },

  // ───────── ARUNACHAL PRADESH ─────────
  {
    id: 'itanagar',
    name: 'Itanagar',
    region: 'Arunachal Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'hgi-igpark', name: 'Indira Gandhi Park Ground', lat: 27.0844, lon: 93.6053, setting: 'Hill town open park' },
      { id: 'hgi-naharlagun', name: 'Rajiv Gandhi Stadium Naharlagun', lat: 27.1059, lon: 93.6968, setting: 'Valley multi-sport stadium' },
      { id: 'hgi-rgu', name: 'Rajiv Gandhi University Field', lat: 27.1476, lon: 93.7573, setting: 'Forested campus ground' },
    ],
  },

  // ───────── ASSAM ─────────
  {
    id: 'guwahati',
    name: 'Guwahati',
    region: 'Assam',
    regionKind: 'state',
    venues: [
      { id: 'gau-barsapara', name: 'Barsapara Cricket Stadium', lat: 26.1404, lon: 91.7378, setting: 'Southern hillside stadium' },
      { id: 'gau-nehru', name: 'Nehru Stadium Guwahati', lat: 26.1816, lon: 91.7568, setting: 'Central city stadium' },
      { id: 'gau-iitg', name: 'IIT Guwahati Cricket Ground', lat: 26.1878, lon: 91.6916, setting: 'North bank campus turf' },
    ],
  },

  // ───────── BIHAR ─────────
  {
    id: 'patna',
    name: 'Patna',
    region: 'Bihar',
    regionKind: 'state',
    venues: [
      { id: 'pat-moinul', name: 'Moin-ul-Haq Stadium', lat: 25.6033, lon: 85.1636, setting: 'Central city stadium' },
      { id: 'pat-urja', name: 'Urja Stadium', lat: 25.6197, lon: 85.1072, setting: 'West Patna open turf' },
      { id: 'pat-rajgir', name: 'Rajgir International Sports Ground', lat: 25.0268, lon: 85.4242, setting: 'Open foothills complex' },
    ],
  },

  // ───────── CHHATTISGARH ─────────
  {
    id: 'raipur',
    name: 'Raipur',
    region: 'Chhattisgarh',
    regionKind: 'state',
    venues: [
      { id: 'rpr-nava', name: 'Shaheed Veer Narayan Singh Stadium', lat: 21.2016, lon: 81.8256, setting: 'Nava Raipur open arena' },
      { id: 'rpr-sc', name: 'Science College Ground', lat: 21.2478, lon: 81.5945, setting: 'Campus open maidan' },
      { id: 'rpr-bhilai', name: 'BSP Sector 1 Ground (Bhilai)', lat: 21.2011, lon: 81.3917, setting: 'Township cricket ground' },
    ],
  },

  // ───────── GOA ─────────
  {
    id: 'panaji',
    name: 'Panaji & Margao',
    region: 'Goa',
    regionKind: 'state',
    venues: [
      { id: 'goa-campal', name: 'Campal DB Bandodkar Ground', lat: 15.4932, lon: 73.8168, setting: 'Mandovi riverfront ground' },
      { id: 'goa-porvorim', name: 'GCA Academy Ground (Porvorim)', lat: 15.5349, lon: 73.8294, setting: 'Plateau cricket academy' },
      { id: 'goa-margao', name: 'MCC Ground (Margao)', lat: 15.2764, lon: 73.9571, setting: 'South Goa town turf' },
    ],
  },

  // ───────── GUJARAT ─────────
  {
    id: 'ahmedabad',
    name: 'Ahmedabad & Gandhinagar',
    region: 'Gujarat',
    regionKind: 'state',
    venues: [
      { id: 'amd-motera', name: 'Narendra Modi Stadium (Motera)', lat: 23.0917, lon: 72.5975, setting: 'Sabarmati mega stadium' },
      { id: 'amd-sardar', name: 'Sardar Patel Stadium (Navrangpura)', lat: 23.0402, lon: 72.5641, setting: 'Central city ground' },
      { id: 'amd-gnr', name: 'IIT Gandhinagar Cricket Field', lat: 23.2114, lon: 72.6842, setting: 'Riverbank campus ground' },
    ],
  },
  {
    id: 'surat',
    name: 'Surat',
    region: 'Gujarat',
    regionKind: 'state',
    venues: [
      { id: 'stv-lalbhai', name: 'Lalabhai Contractor Stadium', lat: 21.1695, lon: 72.7717, setting: 'Coastal suburban stadium' },
      { id: 'stv-svnit', name: 'SVNIT Campus Ground', lat: 21.1663, lon: 72.7832, setting: 'University open turf' },
      { id: 'stv-dumas', name: 'Dumas Coastal Sports Field', lat: 21.0844, lon: 72.7102, setting: 'Sea-breeze open ground' },
    ],
  },
  {
    id: 'rajkot',
    name: 'Rajkot',
    region: 'Gujarat',
    regionKind: 'state',
    venues: [
      { id: 'raj-niranjan', name: 'Niranjan Shah Stadium (Khandheri)', lat: 22.3627, lon: 70.7102, setting: 'Highway open stadium' },
      { id: 'raj-madhavrao', name: 'Madhavrao Scindia Ground', lat: 22.3019, lon: 70.7931, setting: 'Central race-course turf' },
      { id: 'raj-saurashtra', name: 'Saurashtra University Field', lat: 22.2909, lon: 70.7429, setting: 'West campus cricket field' },
    ],
  },

  // ───────── HARYANA ─────────
  {
    id: 'gurugram',
    name: 'Gurugram',
    region: 'Haryana',
    regionKind: 'state',
    venues: [
      { id: 'ggn-tau', name: 'Tau Devi Lal Cricket Stadium', lat: 28.4392, lon: 77.0402, setting: 'Urban sports complex' },
      { id: 'ggn-ter', name: 'TERI Gram Oval', lat: 28.4285, lon: 77.1528, setting: 'Aravalli green belt oval' },
      { id: 'ggn-nehru', name: 'Nehru Stadium Gurugram', lat: 28.4631, lon: 77.0294, setting: 'Old city municipal ground' },
    ],
  },
  {
    id: 'rohtak',
    name: 'Rohtak & Panchkula',
    region: 'Haryana',
    regionKind: 'state',
    venues: [
      { id: 'hr-lahli', name: 'Chaudhary Bansi Lal Stadium (Lahli)', lat: 28.9182, lon: 76.4737, setting: 'Rural open cricket ground' },
      { id: 'hr-pkl', name: 'Tau Devi Lal Stadium (Panchkula)', lat: 30.6929, lon: 76.8588, setting: 'Shivalik foothills stadium' },
      { id: 'hr-mdu', name: 'MDU Sports Complex (Rohtak)', lat: 28.8768, lon: 76.6213, setting: 'University turf complex' },
    ],
  },

  // ───────── HIMACHAL PRADESH ─────────
  {
    id: 'dharamshala',
    name: 'Dharamshala & Shimla',
    region: 'Himachal Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'hp-dharm', name: 'HPCA Stadium Dharamshala', lat: 32.1976, lon: 76.3259, setting: 'Mountain-air stadium' },
      { id: 'hp-shimla', name: 'Annandale Ground (Shimla)', lat: 31.1142, lon: 77.1573, setting: 'Deodar valley flat ground' },
      { id: 'hp-nadaun', name: 'Amter Cricket Ground (Nadaun)', lat: 31.7897, lon: 76.3422, setting: 'Open valley turf' },
    ],
  },

  // ───────── JHARKHAND ─────────
  {
    id: 'ranchi',
    name: 'Ranchi',
    region: 'Jharkhand',
    regionKind: 'state',
    venues: [
      { id: 'ixr-jsca', name: 'JSCA International Stadium', lat: 23.3106, lon: 85.2749, setting: 'Dhurwa open stadium' },
      { id: 'ixr-mecon', name: 'MECON Stadium', lat: 23.3441, lon: 85.3188, setting: 'Township cricket ground' },
      { id: 'ixr-bit', name: 'BIT Mesra Cricket Oval', lat: 23.4123, lon: 85.4399, setting: 'Green riverside campus' },
    ],
  },
  {
    id: 'jamshedpur',
    name: 'Jamshedpur',
    region: 'Jharkhand',
    regionKind: 'state',
    venues: [
      { id: 'ixw-keenan', name: 'Keenan Stadium', lat: 22.8058, lon: 86.1852, setting: 'Historic city stadium' },
      { id: 'ixw-jrd', name: 'JRD Tata Sports Complex', lat: 22.8055, lon: 86.1873, setting: 'Multi-sport complex' },
      { id: 'ixw-gopal', name: 'Gopal Maidan', lat: 22.7972, lon: 86.1829, setting: 'Open central maidan' },
    ],
  },

  // ───────── KERALA ─────────
  {
    id: 'kochi',
    name: 'Kochi',
    region: 'Kerala',
    regionKind: 'state',
    venues: [
      { id: 'cok-jln', name: 'Jawaharlal Nehru Stadium (Kaloor)', lat: 9.9972, lon: 76.3008, setting: 'Central metro stadium' },
      { id: 'cok-fort', name: 'Fort Kochi Parade Ground', lat: 9.9669, lon: 76.2435, setting: 'Harbour sea-breeze maidan' },
      { id: 'cok-cusat', name: 'CUSAT Cricket Field', lat: 10.0439, lon: 76.3266, setting: 'Open campus ground' },
    ],
  },
  {
    id: 'thiruvananthapuram',
    name: 'Thiruvananthapuram',
    region: 'Kerala',
    regionKind: 'state',
    venues: [
      { id: 'trv-greenfield', name: 'Greenfield International Stadium', lat: 8.5707, lon: 76.8853, setting: 'Suburban coastal bowl' },
      { id: 'trv-univ', name: 'University Stadium Palayam', lat: 8.5015, lon: 76.9517, setting: 'Central town stadium' },
      { id: 'trv-stx', name: "St. Xavier's College Ground (Thumba)", lat: 8.5542, lon: 76.8669, setting: 'Coastal campus oval' },
    ],
  },

  // ───────── MADHYA PRADESH ─────────
  {
    id: 'indore',
    name: 'Indore',
    region: 'Madhya Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'idr-holkar', name: 'Holkar Cricket Stadium', lat: 22.7243, lon: 75.8796, setting: 'Central city stadium' },
      { id: 'idr-emerald', name: 'Emerald Heights Ground', lat: 22.6499, lon: 75.8404, setting: 'Outskirts green campus' },
      { id: 'idr-nehru', name: 'Nehru Stadium Indore', lat: 22.7124, lon: 75.8878, setting: 'Multi-sport open ground' },
    ],
  },
  {
    id: 'bhopal',
    name: 'Bhopal',
    region: 'Madhya Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'bho-bab', name: 'Bab-e-Ali Stadium', lat: 23.2571, lon: 77.3822, setting: 'Central cricket ground' },
      { id: 'bho-tt', name: 'TT Nagar Stadium', lat: 23.2356, lon: 77.3987, setting: 'Lake-zone multi-sport field' },
      { id: 'bho-bhel', name: 'BHEL Sports Complex', lat: 23.2496, lon: 77.4706, setting: 'East township open turf' },
    ],
  },

  // ───────── MAHARASHTRA ─────────
  {
    id: 'mumbai',
    name: 'Mumbai',
    region: 'Maharashtra',
    regionKind: 'state',
    venues: [
      { id: 'bom-wankhede', name: 'Wankhede Stadium (Marine Drive)', lat: 18.9389, lon: 72.8258, setting: 'Sea-front international stadium' },
      { id: 'bom-shivaji', name: 'Shivaji Park (Dadar)', lat: 19.0273, lon: 72.8387, setting: 'Coastal open maidan' },
      { id: 'bom-dy', name: 'DY Patil Stadium (Navi Mumbai)', lat: 19.0437, lon: 73.0268, setting: 'Navi Mumbai open stadium' },
      { id: 'bom-bkc', name: 'Sharad Pawar Academy (BKC)', lat: 19.0672, lon: 72.8647, setting: 'Central creek-side ground' },
    ],
  },
  {
    id: 'pune',
    name: 'Pune',
    region: 'Maharashtra',
    regionKind: 'state',
    venues: [
      { id: 'pnq-gahuje', name: 'MCA Stadium (Gahunje)', lat: 18.6745, lon: 73.7066, setting: 'Expressway outskirts stadium' },
      { id: 'pnq-nehru', name: 'Nehru Stadium (Swargate)', lat: 18.4981, lon: 73.8576, setting: 'Central city stadium' },
      { id: 'pnq-deccan', name: 'Deccan Gymkhana Ground', lat: 18.5162, lon: 73.8371, setting: 'Inner-city historic club' },
    ],
  },
  {
    id: 'nagpur',
    name: 'Nagpur',
    region: 'Maharashtra',
    regionKind: 'state',
    venues: [
      { id: 'nag-jamtha', name: 'VCA Stadium (Jamtha)', lat: 21.0136, lon: 79.0398, setting: 'South outskirts arena' },
      { id: 'nag-civil', name: 'VCA Ground (Civil Lines)', lat: 21.1536, lon: 79.0772, setting: 'Central tree-lined ground' },
      { id: 'nag-vnit', name: 'VNIT Cricket Field', lat: 21.1243, lon: 79.0512, setting: 'Campus open turf' },
    ],
  },

  // ───────── MANIPUR ─────────
  {
    id: 'imphal',
    name: 'Imphal',
    region: 'Manipur',
    regionKind: 'state',
    venues: [
      { id: 'imf-luwangpokpa', name: 'Luwangpokpa Cricket Stadium', lat: 24.8403, lon: 93.9277, setting: 'North valley cricket turf' },
      { id: 'imf-khuman', name: 'Khuman Lampak Sports Complex', lat: 24.8256, lon: 93.9478, setting: 'City multi-sport complex' },
      { id: 'imf-mu', name: 'Manipur University Ground', lat: 24.7521, lon: 93.9272, setting: 'Southern campus oval' },
    ],
  },

  // ───────── MEGHALAYA ─────────
  {
    id: 'shillong',
    name: 'Shillong',
    region: 'Meghalaya',
    regionKind: 'state',
    venues: [
      { id: 'shl-polo', name: 'Polo Ground (JN Stadium)', lat: 25.5818, lon: 91.8944, setting: 'Hill-city central maidan' },
      { id: 'shl-nehu', name: 'NEHU Campus Ground', lat: 25.6095, lon: 91.8981, setting: 'Pine-forest university oval' },
      { id: 'shl-nong', name: 'Nongthymmai Cricket Field', lat: 25.5687, lon: 91.9082, setting: 'Open residential field' },
    ],
  },

  // ───────── MIZORAM ─────────
  {
    id: 'aizawl',
    name: 'Aizawl',
    region: 'Mizoram',
    regionKind: 'state',
    venues: [
      { id: 'ajl-suaka', name: 'Suaka Cricket Ground (Sihhmui)', lat: 23.7995, lon: 92.6518, setting: 'Hill-ridge cricket stadium' },
      { id: 'ajl-lammual', name: 'Lammual (Assam Rifles Ground)', lat: 23.7271, lon: 92.7176, setting: 'Central hilltop maidan' },
      { id: 'ajl-mzu', name: 'Mizoram University Ground', lat: 23.7368, lon: 92.6629, setting: 'Green hillside field' },
    ],
  },

  // ───────── NAGALAND ─────────
  {
    id: 'kohima-dimapur',
    name: 'Dimapur & Kohima',
    region: 'Nagaland',
    regionKind: 'state',
    venues: [
      { id: 'nl-sovima', name: 'Nagaland Cricket Stadium (Sovima)', lat: 25.8621, lon: 93.7586, setting: 'Foothills cricket arena' },
      { id: 'nl-ddsc', name: 'DDSC Stadium Dimapur', lat: 25.9069, lon: 93.7275, setting: 'Open town sports ground' },
      { id: 'nl-ig-kohima', name: 'Indira Gandhi Stadium Kohima', lat: 25.6987, lon: 94.0933, setting: 'Mountain-ridge stadium' },
    ],
  },

  // ───────── ODISHA ─────────
  {
    id: 'bhubaneswar',
    name: 'Bhubaneswar & Cuttack',
    region: 'Odisha',
    regionKind: 'state',
    venues: [
      { id: 'bbi-barabati', name: 'Barabati Stadium (Cuttack)', lat: 20.4811, lon: 85.8686, setting: 'Historic river-city stadium' },
      { id: 'bbi-kalinga', name: 'Kalinga Stadium Complex', lat: 20.2908, lon: 85.8256, setting: 'Central multi-sport complex' },
      { id: 'bbi-kiit', name: 'KIIT Cricket Stadium', lat: 20.3547, lon: 85.8189, setting: 'University open oval' },
    ],
  },

  // ───────── PUNJAB ─────────
  {
    id: 'mohali',
    name: 'Mohali & Amritsar',
    region: 'Punjab',
    regionKind: 'state',
    venues: [
      { id: 'pb-pca', name: 'IS Bindra PCA Stadium (Mohali)', lat: 30.6908, lon: 76.7375, setting: 'Open urban cricket stadium' },
      { id: 'pb-gandhi', name: 'Gandhi Grounds (Amritsar)', lat: 31.6442, lon: 74.8726, setting: 'Historic open park ground' },
      { id: 'pb-patiala', name: 'Dhruv Pandove Stadium (Patiala)', lat: 30.3358, lon: 76.3852, setting: 'Cantonment turf ground' },
    ],
  },

  // ───────── RAJASTHAN ─────────
  {
    id: 'jaipur',
    name: 'Jaipur',
    region: 'Rajasthan',
    regionKind: 'state',
    venues: [
      { id: 'jai-sms', name: 'Sawai Mansingh Stadium', lat: 26.8942, lon: 75.8034, setting: 'Central city stadium' },
      { id: 'jai-kln', name: 'KL Saini Stadium (Mansarovar)', lat: 26.8548, lon: 75.7699, setting: 'Suburban cricket oval' },
      { id: 'jai-mnit', name: 'MNIT Jaipur Ground', lat: 26.8639, lon: 75.8108, setting: 'Green university field' },
    ],
  },
  {
    id: 'jodhpur',
    name: 'Jodhpur & Udaipur',
    region: 'Rajasthan',
    regionKind: 'state',
    venues: [
      { id: 'jdh-barkatullah', name: 'Barkatullah Khan Stadium (Jodhpur)', lat: 26.2718, lon: 73.0056, setting: 'Open desert-edge stadium' },
      { id: 'udr-shikarbadi', name: 'Shikarbadi Cricket Ground (Udaipur)', lat: 24.5453, lon: 73.6942, setting: 'Aravalli hillside oval' },
      { id: 'udr-gandhi', name: 'Gandhi Ground (Udaipur)', lat: 24.5931, lon: 73.6955, setting: 'Central town maidan' },
    ],
  },

  // ───────── SIKKIM ─────────
  {
    id: 'gangtok',
    name: 'Gangtok',
    region: 'Sikkim',
    regionKind: 'state',
    venues: [
      { id: 'sk-mining', name: 'Sikkim Cricket Ground (Mining, Rangpo)', lat: 27.1819, lon: 88.5067, setting: 'Teesta river valley turf' },
      { id: 'sk-paljor', name: 'Paljor Stadium (Gangtok)', lat: 27.3346, lon: 88.6143, setting: 'Highland hillside stadium' },
      { id: 'sk-tashi', name: 'Tashi Namgyal Academy Field', lat: 27.3389, lon: 88.6104, setting: 'Hill campus practice pitch' },
    ],
  },

  // ───────── TAMIL NADU ─────────
  {
    id: 'chennai',
    name: 'Chennai',
    region: 'Tamil Nadu',
    regionKind: 'state',
    venues: [
      { id: 'maa-chepauk', name: 'MA Chidambaram Stadium (Chepauk)', lat: 13.0628, lon: 80.2793, setting: 'Marina coastal stadium' },
      { id: 'maa-iitm', name: 'Chemplast / IIT Madras Ground', lat: 12.9906, lon: 80.2336, setting: 'Forested green campus oval' },
      { id: 'maa-murugappa', name: 'Sri Ramachandra / Murugappa Ground', lat: 13.0389, lon: 80.1456, setting: 'West Chennai turf ground' },
    ],
  },
  {
    id: 'coimbatore',
    name: 'Coimbatore & Madurai',
    region: 'Tamil Nadu',
    regionKind: 'state',
    venues: [
      { id: 'cjb-snr', name: 'SNR College Cricket Ground', lat: 11.0235, lon: 76.9891, setting: 'First-class college oval' },
      { id: 'cjb-nehru', name: 'Nehru Stadium Coimbatore', lat: 11.0056, lon: 76.9684, setting: 'Central municipal stadium' },
      { id: 'ixm-mdu', name: 'Race Course / NPR Ground (Madurai)', lat: 9.9395, lon: 78.1328, setting: 'Open southern town ground' },
    ],
  },

  // ───────── TELANGANA ─────────
  {
    id: 'hyderabad',
    name: 'Hyderabad',
    region: 'Telangana',
    regionKind: 'state',
    venues: [
      { id: 'hyd-uppal', name: 'Rajiv Gandhi Intl Stadium (Uppal)', lat: 17.4065, lon: 78.5505, setting: 'East Hyderabad stadium' },
      { id: 'hyd-gymkhana', name: 'Gymkhana Ground (Secunderabad)', lat: 17.4418, lon: 78.4902, setting: 'Open cantonment ground' },
      { id: 'hyd-gachibowli', name: 'Gachibowli Sports Complex', lat: 17.4468, lon: 78.3489, setting: 'West Hyderabad open arena' },
    ],
  },

  // ───────── TRIPURA ─────────
  {
    id: 'agartala',
    name: 'Agartala',
    region: 'Tripura',
    regionKind: 'state',
    venues: [
      { id: 'ixa-mbb', name: 'MBB Stadium (Agartala)', lat: 23.8396, lon: 91.2817, setting: 'Central town cricket stadium' },
      { id: 'ixa-narsingarh', name: 'PTHS Narsingarh Ground', lat: 23.8891, lon: 91.2464, setting: 'North suburban turf' },
      { id: 'ixa-umakanta', name: 'Umakanta Academy Field', lat: 23.8323, lon: 91.2856, setting: 'Heritage open field' },
    ],
  },

  // ───────── UTTAR PRADESH ─────────
  {
    id: 'lucknow',
    name: 'Lucknow',
    region: 'Uttar Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'lko-ekana', name: 'Ekana Cricket Stadium (Gomti Nagar)', lat: 26.8114, lon: 81.0156, setting: 'Open suburban stadium' },
      { id: 'lko-kd', name: 'KD Singh Babu Stadium', lat: 26.8559, lon: 80.9355, setting: 'Central city stadium' },
      { id: 'lko-iim', name: 'IIM Lucknow Cricket Ground', lat: 26.9296, lon: 80.8964, setting: 'North green campus oval' },
    ],
  },
  {
    id: 'kanpur-noida',
    name: 'Kanpur & Noida',
    region: 'Uttar Pradesh',
    regionKind: 'state',
    venues: [
      { id: 'up-greenpark', name: 'Green Park Stadium (Kanpur)', lat: 26.4822, lon: 80.3478, setting: 'Ganga riverbank stadium' },
      { id: 'up-noida', name: 'Shaheed Vijay Singh Pathik Ground (Greater Noida)', lat: 28.4426, lon: 77.5256, setting: 'Outskirts open stadium' },
      { id: 'up-varanasi', name: 'Dr Sampurnanand Stadium (Varanasi)', lat: 25.3106, lon: 82.9901, setting: 'City multi-sport ground' },
    ],
  },

  // ───────── UTTARAKHAND ─────────
  {
    id: 'dehradun',
    name: 'Dehradun',
    region: 'Uttarakhand',
    regionKind: 'state',
    venues: [
      { id: 'ded-rg', name: 'Rajiv Gandhi Intl Stadium (Raipur)', lat: 30.3052, lon: 78.0819, setting: 'Foothills valley stadium' },
      { id: 'ded-abhimanyu', name: 'Abhimanyu Cricket Academy', lat: 30.3712, lon: 78.0683, setting: 'Mussoorie-side academy turf' },
      { id: 'ded-fri', name: 'FRI Campus Ground', lat: 30.3438, lon: 77.9996, setting: 'Forested heritage campus' },
    ],
  },

  // ───────── WEST BENGAL ─────────
  {
    id: 'kolkata',
    name: 'Kolkata',
    region: 'West Bengal',
    regionKind: 'state',
    venues: [
      { id: 'ccu-eden', name: 'Eden Gardens', lat: 22.5646, lon: 88.3433, setting: 'Hooghly riverfront stadium' },
      { id: 'ccu-maidan', name: 'Kolkata Maidan Pitches', lat: 22.5565, lon: 88.3484, setting: 'Vast open city park' },
      { id: 'ccu-ju', name: 'Jadavpur University (Salt Lake Campus)', lat: 22.5608, lon: 88.4139, setting: 'East suburban open turf' },
    ],
  },
  {
    id: 'siliguri',
    name: 'Siliguri',
    region: 'West Bengal',
    regionKind: 'state',
    venues: [
      { id: 'ixb-kanchenjunga', name: 'Kanchenjunga Stadium', lat: 26.7176, lon: 88.4264, setting: 'Central foothills stadium' },
      { id: 'ixb-nbu', name: 'North Bengal University Ground', lat: 26.7099, lon: 88.3526, setting: 'Suburban green campus' },
      { id: 'ixb-deshbandhu', name: 'Deshbandhupara Club Field', lat: 26.7061, lon: 88.4314, setting: 'Neighbourhood open field' },
    ],
  },
];

export function findIndiaCity(id: string): IndiaCity | undefined {
  return INDIA_CITIES.find((c) => c.id === id);
}
