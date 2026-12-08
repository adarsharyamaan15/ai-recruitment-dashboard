import { countries as countriesList } from 'countries-list';
import { countries as countryCities, states } from 'country-cities';

export interface CountryData {
  name: string;
  code: string;
  states: StateData[];
}

export interface StateData {
  name: string;
  code: string;
  cities: string[];
}

// Get all countries with their data
export const getAllCountries = (): CountryData[] => {
  return countryCities.all().map((country: any) => ({
    name: country.name,
    code: country.isoCode,
    states: getStatesByCountry(country.isoCode)
  }));
};

// Get states for a specific country
export const getStatesByCountry = (countryCode: string): StateData[] => {
  const stateObjs = states.getByCountry(countryCode);
  let statesList = stateObjs.map((state: any) => ({
    name: state.name,
    code: state.isoCode,
    cities: getCitiesByState(countryCode, state.isoCode)
  }));
  
  // Handle Delhi/NCR for India
  if (countryCode === 'IN') {
    // Replace "Delhi" with "Delhi/NCR" if it exists
    statesList = statesList.map(state => 
      state.code === 'DL' && state.name === 'Delhi'
        ? { ...state, name: 'Delhi/NCR' }
        : state
    );
    
    // Check if Delhi/NCR already exists
    const delhiNCRExists = statesList.find(state => state.code === 'DL' && state.name === 'Delhi/NCR');
    if (!delhiNCRExists) {
      // Add Delhi/NCR if it doesn't exist
      statesList.push({
        name: 'Delhi/NCR',
        code: 'DL',
        cities: getCitiesByState(countryCode, 'DL')
      });
    }
    
    // Sort the list alphabetically by name
    statesList.sort((a, b) => a.name.localeCompare(b.name));
  }
  
  return statesList;
};

// Simple city data for common states
const cityData: { [key: string]: { [key: string]: string[] } } = {
  'US': {
    'CA': ['Los Angeles', 'San Francisco', 'San Diego', 'Sacramento', 'Fresno', 'Oakland', 'Long Beach', 'Bakersfield', 'Anaheim', 'Santa Ana'],
    'NY': ['New York City', 'Buffalo', 'Rochester', 'Yonkers', 'Syracuse', 'Albany', 'New Rochelle', 'Mount Vernon', 'Schenectady', 'Utica'],
    'TX': ['Houston', 'San Antonio', 'Dallas', 'Austin', 'Fort Worth', 'El Paso', 'Arlington', 'Corpus Christi', 'Plano', 'Lubbock'],
    'FL': ['Jacksonville', 'Miami', 'Tampa', 'Orlando', 'St. Petersburg', 'Hialeah', 'Tallahassee', 'Fort Lauderdale', 'Port St. Lucie', 'Cape Coral'],
    'IL': ['Chicago', 'Aurora', 'Rockford', 'Joliet', 'Naperville', 'Springfield', 'Peoria', 'Elgin', 'Waukegan', 'Champaign']
  },
  'CA': {
    'ON': ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton', 'London', 'Markham', 'Vaughan', 'Kitchener', 'Windsor'],
    'BC': ['Vancouver', 'Surrey', 'Burnaby', 'Richmond', 'Abbotsford', 'Coquitlam', 'Kelowna', 'Nanaimo', 'Kamloops', 'Victoria'],
    'AB': ['Calgary', 'Edmonton', 'Red Deer', 'Lethbridge', 'Medicine Hat', 'Grande Prairie', 'Airdrie', 'Spruce Grove', 'Leduc', 'Fort Saskatchewan']
  },
  'IN': {
    'MH': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Aurangabad', 'Solapur', 'Kolhapur', 'Amravati', 'Nanded', 'Wardha', 'Gondia', 'Chandrapur', 'Yavatmal', 'Akola'],
    'DL': ['New Delhi', 'Delhi', 'Faridabad', 'Gurgaon', 'Noida', 'Ghaziabad', 'Greater Noida', 'Sonipat', 'Panipat', 'Karnal', 'Rohtak', 'Hisar', 'Yamunanagar', 'Ambala', 'Kurukshetra'],
    'KA': ['Bangalore', 'Mysore', 'Hubli', 'Mangalore', 'Belgaum', 'Gulbarga', 'Davanagere', 'Bellary', 'Bijapur', 'Shimoga', 'Tumkur', 'Mandya', 'Hassan', 'Chitradurga', 'Kolar'],
    'TN': ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tiruchirappalli', 'Vellore', 'Erode', 'Tiruppur', 'Dindigul', 'Thoothukkudi', 'Tirunelveli', 'Kanchipuram', 'Kumbakonam', 'Thanjavur', 'Karaikudi'],
    'AP': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Kurnool', 'Kakinada', 'Rajahmundry', 'Tirupati', 'Anantapur', 'Kadapa', 'Eluru', 'Ongole', 'Chittoor', 'Srikakulam', 'Vizianagaram'],
    'TG': ['Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad', 'Adilabad', 'Khammam', 'Nalgonda', 'Medak', 'Rangareddy', 'Mahbubnagar', 'Siddipet', 'Jagtial', 'Peddapalli', 'Bhadradri', 'Kumuram Bheem'],
    'KL': ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam', 'Alappuzha', 'Palakkad', 'Malappuram', 'Kannur', 'Kasaragod', 'Pathanamthitta', 'Idukki', 'Wayanad', 'Kottayam', 'Ernakulam'],
    'GJ': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar', 'Anand', 'Bharuch', 'Valsad', 'Navsari', 'Mehsana', 'Patan', 'Surendranagar', 'Kutch'],
    'RJ': ['Jaipur', 'Jodhpur', 'Kota', 'Bikaner', 'Ajmer', 'Udaipur', 'Bhilwara', 'Alwar', 'Sri Ganganagar', 'Sikar', 'Tonk', 'Pali', 'Barmer', 'Jaisalmer', 'Churu'],
    'MP': ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Dewas', 'Satna', 'Ratlam', 'Rewa', 'Murwara', 'Singrauli', 'Burhanpur', 'Khandwa', 'Chhindwara'],
    'UP': ['Lucknow', 'Kanpur', 'Ghaziabad', 'Agra', 'Varanasi', 'Meerut', 'Allahabad', 'Bareilly', 'Aligarh', 'Moradabad', 'Saharanpur', 'Gorakhpur', 'Noida', 'Firozabad', 'Jhansi'],
    'WB': ['Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Bardhaman', 'Malda', 'Baharampur', 'Habra', 'Kharagpur', 'Shantiniketan', 'Darjeeling', 'Bankura', 'Purulia', 'Cooch Behar'],
    'HR': ['Gurgaon', 'Faridabad', 'Panipat', 'Yamunanagar', 'Rohtak', 'Hisar', 'Karnal', 'Sonipat', 'Panchkula', 'Ambala', 'Bhiwani', 'Sirsa', 'Charkhi Dadri', 'Fatehabad', 'Jind'],
    'PB': ['Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala', 'Bathinda', 'Pathankot', 'Moga', 'Hoshiarpur', 'Batala', 'Muktsar', 'Firozpur', 'Kapurthala', 'Sangrur', 'Barnala', 'Fazilka'],
    'JH': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar', 'Hazaribagh', 'Giridih', 'Dumka', 'Phusro', 'Adityapur', 'Chatra', 'Gumla', 'Koderma', 'Pakur', 'Sahebganj'],
    'OR': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Brahmapur', 'Sambalpur', 'Puri', 'Baleshwar', 'Baripada', 'Bhadrak', 'Balangir', 'Jharsuguda', 'Bargarh', 'Angul', 'Dhenkanal', 'Kendujhar']
  }
};

// Get cities for a specific state
export const getCitiesByState = (countryCode: string, stateCode: string): string[] => {
  try {
    const countryCities = cityData[countryCode];
    if (!countryCities) return [];
    
    const stateCities = countryCities[stateCode];
    return stateCities || [];
  } catch (error) {
    console.error('Error getting cities:', error);
    return [];
  }
};

// Get all countries as a simple list for dropdowns
export const getCountriesList = () => {
  return countryCities.all().map((country: any) => ({
    code: country.isoCode,
    name: country.name
  }));
};

// Get states for a country as a simple list for dropdowns
export const getStatesList = (countryCode: string) => {
  const stateObjs = states.getByCountry(countryCode);
  let statesList = stateObjs.map((state: any) => ({
    code: state.isoCode,
    name: state.name
  }));
  
  // Handle Delhi/NCR for India
  if (countryCode === 'IN') {
    // Replace "Delhi" with "Delhi/NCR" if it exists
    statesList = statesList.map(state => 
      state.code === 'DL' && state.name === 'Delhi'
        ? { ...state, name: 'Delhi/NCR' }
        : state
    );
    
    // Check if Delhi/NCR already exists
    const delhiNCRExists = statesList.find(state => state.code === 'DL' && state.name === 'Delhi/NCR');
    if (!delhiNCRExists) {
      // Add Delhi/NCR if it doesn't exist
      statesList.push({
        code: 'DL',
        name: 'Delhi/NCR'
      });
    }
    
    // Sort the list alphabetically by name
    statesList.sort((a, b) => a.name.localeCompare(b.name));
  }
  
  return statesList;
};

// Get cities for a state as a simple list for dropdowns
export const getCitiesList = (countryCode: string, stateCode: string): string[] => {
  return getCitiesByState(countryCode, stateCode);
};

// Helper functions for backward compatibility
export function getCountryByCode(code: string): CountryData | undefined {
  const country = countryCities.all().find((c: any) => c.isoCode === code);
  if (!country) return undefined;
  
  return {
    name: country.name,
    code: country.isoCode,
    states: getStatesByCountry(country.isoCode)
  };
}

export function getStateByCode(countryCode: string, stateCode: string): StateData | undefined {
  const stateObjs = states.getByCountry(countryCode);
  const state = stateObjs.find((s: any) => s.isoCode === stateCode);
  if (!state) return undefined;
  
  return {
    name: state.name,
    code: state.isoCode,
    cities: getCitiesByState(countryCode, state.isoCode)
  };
}

export function getCities(countryCode: string, stateCode: string): string[] {
  return getCitiesByState(countryCode, stateCode);
}

// Get all countries with their calling codes for phone number selection
const allCountryCodes = Object.entries(countriesList).map(([code, country]) => ({
  code: `+${country.phone}`,
  country: country.name,
  countryCode: code
}));

// Group by phone code and select the most representative country for each code
const phoneCodeGroups = new Map<string, typeof allCountryCodes[0]>();

allCountryCodes.forEach(item => {
  if (!phoneCodeGroups.has(item.code)) {
    phoneCodeGroups.set(item.code, item);
  } else {
    // If we already have this phone code, prefer countries with shorter names
    // (usually the main country rather than territories)
    const existing = phoneCodeGroups.get(item.code)!;
    if (item.country.length < existing.country.length) {
      phoneCodeGroups.set(item.code, item);
    }
  }
});

export const countryCodes = Array.from(phoneCodeGroups.values())
  .sort((a, b) => {
    // Sort by country name for better UX
    return a.country.localeCompare(b.country);
  });

// Export the comprehensive countries data for backward compatibility
export const countries: CountryData[] = getAllCountries();

// Utility functions for form handling
export const getCountryOptions = () => {
  return getCountriesList().map(country => ({
    value: country.code,
    label: country.name
  }));
};

export const getStateOptions = (countryCode: string) => {
  return getStatesList(countryCode).map(state => ({
    value: state.code,
    label: state.name
  }));
};

export const getCityOptions = (countryCode: string, stateCode: string) => {
  return getCitiesList(countryCode, stateCode).map(city => ({
    value: city,
    label: city
  }));
};

// Search functions for autocomplete
export const searchCountries = (query: string) => {
  const countries = getCountriesList();
  return countries.filter((country: any) => 
    country.name.toLowerCase().includes(query.toLowerCase())
  );
};

export const searchStates = (countryCode: string, query: string) => {
  const states = getStatesList(countryCode);
  return states.filter((state: any) => 
    state.name.toLowerCase().includes(query.toLowerCase())
  );
};

export const searchCities = (countryCode: string, stateCode: string, query: string) => {
  const cities = getCitiesList(countryCode, stateCode);
  return cities.filter((city: string) => 
    city.toLowerCase().includes(query.toLowerCase())
  );
};

// Validation functions
export const isValidCountry = (countryCode: string): boolean => {
  const country = countryCities.all().find((c: any) => c.isoCode === countryCode);
  return country !== undefined;
};

export const isValidState = (countryCode: string, stateCode: string): boolean => {
  const stateObjs = states.getByCountry(countryCode);
  const state = stateObjs.find((s: any) => s.isoCode === stateCode);
  return state !== undefined;
};

export const isValidCity = (countryCode: string, stateCode: string, cityName: string): boolean => {
  const cities = getCitiesList(countryCode, stateCode);
  return cities.includes(cityName);
};

// Get location display string
export const getLocationDisplay = (countryCode: string, stateCode?: string, cityName?: string): string => {
  const country = countryCities.all().find((c: any) => c.isoCode === countryCode);
  if (!country) return '';
  
  let location = country.name;
  
  if (stateCode) {
    const stateObjs = states.getByCountry(countryCode);
    const state = stateObjs.find((s: any) => s.isoCode === stateCode);
    if (state) {
      location += `, ${state.name}`;
    }
  }
  
  if (cityName) {
    location += `, ${cityName}`;
  }
  
  return location;
}; 