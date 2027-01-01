export interface LocalityOption {
  name: string;
  approxCenter: { lat: number; lng: number };
}

export interface CityDirectoryEntry {
  city: string;
  center: { lat: number; lng: number };
  localities: LocalityOption[];
}

/**
 * Controlled locality reference dataset for Pakistan cities.
 * Note: Coordinates here are ONLY used to center an interactive map view when
 * a user selects a city/area. They are NEVER stored or displayed as a provider's
 * location unless the provider explicitly sets/confirms a service base pin.
 */
export const PAKISTAN_CITIES: CityDirectoryEntry[] = [
  {
    city: 'Islamabad',
    center: { lat: 33.6844, lng: 73.0479 },
    localities: [
      { name: 'F-6', approxCenter: { lat: 33.7294, lng: 73.0752 } },
      { name: 'F-7', approxCenter: { lat: 33.7215, lng: 73.0571 } },
      { name: 'F-8', approxCenter: { lat: 33.7105, lng: 73.0405 } },
      { name: 'F-10', approxCenter: { lat: 33.6912, lng: 73.0124 } },
      { name: 'F-11', approxCenter: { lat: 33.684, lng: 72.9879 } },
      { name: 'G-6', approxCenter: { lat: 33.7156, lng: 73.0844 } },
      { name: 'G-7', approxCenter: { lat: 33.7056, lng: 73.0663 } },
      { name: 'G-8', approxCenter: { lat: 33.6974, lng: 73.0507 } },
      { name: 'G-9', approxCenter: { lat: 33.6881, lng: 73.0329 } },
      { name: 'G-10', approxCenter: { lat: 33.6787, lng: 73.0155 } },
      { name: 'G-11', approxCenter: { lat: 33.6698, lng: 72.9982 } },
      { name: 'G-13', approxCenter: { lat: 33.6512, lng: 72.9634 } },
      { name: 'I-8', approxCenter: { lat: 33.6683, lng: 73.0751 } },
      { name: 'I-9', approxCenter: { lat: 33.6584, lng: 73.0566 } },
      { name: 'I-10', approxCenter: { lat: 33.6486, lng: 73.0393 } },
      { name: 'DHA Phase 2', approxCenter: { lat: 33.5326, lng: 73.1538 } },
      { name: 'Bahria Enclave', approxCenter: { lat: 33.6952, lng: 73.2261 } },
      { name: 'Bani Gala', approxCenter: { lat: 33.7131, lng: 73.1605 } },
      { name: 'Ghauri Town', approxCenter: { lat: 33.6215, lng: 73.1338 } },
      { name: 'PWD Housing Society', approxCenter: { lat: 33.5712, lng: 73.1449 } },
    ],
  },
  {
    city: 'Rawalpindi',
    center: { lat: 33.5651, lng: 73.0169 },
    localities: [
      { name: 'Satellite Town', approxCenter: { lat: 33.6368, lng: 73.0706 } },
      { name: 'Saddar', approxCenter: { lat: 33.5973, lng: 73.0479 } },
      { name: 'Chaklala Scheme 3', approxCenter: { lat: 33.5861, lng: 73.0894 } },
      { name: 'Bahria Town Phase 4', approxCenter: { lat: 33.5473, lng: 73.1246 } },
      { name: 'Bahria Town Phase 7', approxCenter: { lat: 33.5236, lng: 73.0992 } },
      { name: 'Bahria Town Phase 8', approxCenter: { lat: 33.4889, lng: 73.0875 } },
      { name: 'DHA Phase 1', approxCenter: { lat: 33.5419, lng: 73.0977 } },
      { name: 'Westridge', approxCenter: { lat: 33.6052, lng: 73.0161 } },
      { name: 'Commercial Market', approxCenter: { lat: 33.6392, lng: 73.0691 } },
      { name: 'Adiala Road', approxCenter: { lat: 33.5364, lng: 73.0389 } },
      { name: 'Peshawar Road', approxCenter: { lat: 33.6095, lng: 72.9974 } },
    ],
  },
  {
    city: 'Lahore',
    center: { lat: 31.5204, lng: 74.3587 },
    localities: [
      { name: 'Gulberg', approxCenter: { lat: 31.5102, lng: 74.3441 } },
      { name: 'DHA Phase 5', approxCenter: { lat: 31.4625, lng: 74.4086 } },
      { name: 'DHA Phase 6', approxCenter: { lat: 31.4682, lng: 74.4478 } },
      { name: 'Johar Town', approxCenter: { lat: 31.4697, lng: 74.2728 } },
      { name: 'Model Town', approxCenter: { lat: 31.4839, lng: 74.3259 } },
      { name: 'Wapda Town', approxCenter: { lat: 31.4342, lng: 74.2644 } },
      { name: 'Bahria Town', approxCenter: { lat: 31.3675, lng: 74.1844 } },
      { name: 'Garden Town', approxCenter: { lat: 31.5015, lng: 74.3212 } },
      { name: 'Allama Iqbal Town', approxCenter: { lat: 31.5124, lng: 74.2845 } },
      { name: 'Cantt', approxCenter: { lat: 31.5326, lng: 74.3827 } },
    ],
  },
  {
    city: 'Karachi',
    center: { lat: 24.8607, lng: 67.0011 },
    localities: [
      { name: 'DHA Phase 6', approxCenter: { lat: 24.8055, lng: 67.0652 } },
      { name: 'Clifton', approxCenter: { lat: 24.8138, lng: 67.0303 } },
      { name: 'Gulshan-e-Iqbal', approxCenter: { lat: 24.9204, lng: 67.0924 } },
      { name: 'Gulistan-e-Johar', approxCenter: { lat: 24.918, lng: 67.1319 } },
      { name: 'PECHS', approxCenter: { lat: 24.8691, lng: 67.0604 } },
      { name: 'North Nazimabad', approxCenter: { lat: 24.9372, lng: 67.0423 } },
      { name: 'Federal B Area', approxCenter: { lat: 24.9288, lng: 67.0652 } },
      { name: 'Bahria Town Karachi', approxCenter: { lat: 25.0067, lng: 67.3137 } },
      { name: 'Malir', approxCenter: { lat: 24.8934, lng: 67.1956 } },
    ],
  },
  {
    city: 'Peshawar',
    center: { lat: 34.0151, lng: 71.5249 },
    localities: [
      { name: 'Hayatabad', approxCenter: { lat: 33.9861, lng: 71.4285 } },
      { name: 'University Town', approxCenter: { lat: 34.0005, lng: 71.4882 } },
      { name: 'Saddar', approxCenter: { lat: 34.0043, lng: 71.5419 } },
      { name: 'Warsak Road', approxCenter: { lat: 34.0398, lng: 71.5112 } },
      { name: 'DHA Peshawar', approxCenter: { lat: 34.0277, lng: 71.4301 } },
    ],
  },
  {
    city: 'Faisalabad',
    center: { lat: 31.4504, lng: 73.135 },
    localities: [
      { name: 'Peoples Colony', approxCenter: { lat: 31.4117, lng: 73.1086 } },
      { name: 'D Ground', approxCenter: { lat: 31.4087, lng: 73.1095 } },
      { name: 'Madina Town', approxCenter: { lat: 31.4328, lng: 73.1225 } },
      { name: 'Canal Road', approxCenter: { lat: 31.4481, lng: 73.1578 } },
    ],
  },
  {
    city: 'Multan',
    center: { lat: 30.1575, lng: 71.5249 },
    localities: [
      { name: 'Cantt', approxCenter: { lat: 30.1864, lng: 71.4461 } },
      { name: 'Gulgasht Colony', approxCenter: { lat: 30.2221, lng: 71.4774 } },
      { name: 'WAPDA Town', approxCenter: { lat: 30.2547, lng: 71.5162 } },
      { name: 'DHA Multan', approxCenter: { lat: 30.2785, lng: 71.5396 } },
    ],
  },
];

export function getLocalitiesForCity(city: string | null | undefined): LocalityOption[] {
  if (!city) return [];
  const normalized = city.trim().toLowerCase();
  const entry = PAKISTAN_CITIES.find((c) => c.city.toLowerCase() === normalized);
  return entry ? entry.localities : [];
}

export function getCityCenter(
  city: string | null | undefined,
  locality?: string | null
): { lat: number; lng: number } {
  if (city) {
    const entry = PAKISTAN_CITIES.find((c) => c.city.toLowerCase() === city.trim().toLowerCase());
    if (entry) {
      if (locality) {
        const loc = entry.localities.find(
          (l) => l.name.toLowerCase() === locality.trim().toLowerCase()
        );
        if (loc) return loc.approxCenter;
      }
      return entry.center;
    }
  }
  // Default map overview center (Pakistan)
  return { lat: 33.6844, lng: 73.0479 };
}
