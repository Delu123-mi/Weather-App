// API key
const API_KEY = '130783e3fff040702234876ed6be2537';
const API_BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

// DOM elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const locationBtn = document.getElementById('location-btn');
const weatherInfo = document.getElementById('weather-info');
const errorMessage = document.getElementById('error-message');
const recentSearches = document.getElementById('recent-searches');
const recentList = document.getElementById('recent-list');
const funFact = document.getElementById('fun-fact');

// State
let recentCities = JSON.parse(localStorage.getItem('recentCities')) || [];
let isCelsius = true;
let currentTemp = null;

// Fun facts about weather
const weatherFacts = [
    "Did you know? The hottest temperature ever recorded was 56.7°C in Death Valley, California!",
    "A single cloud can weigh more than a million pounds!",
    "Lightning strikes the Earth about 100 times every second!",
    "The coldest temperature ever recorded was -89.2°C in Antarctica!",
    "Rain contains vitamin B12!",
    "There are about 2,000 thunderstorms happening on Earth right now!",
    "Wind is silent until it hits something!",
    "The Sahara Desert once had glaciers!",
    "No two snowflakes are exactly alike!",
    "The UK gets half of its annual rainfall in just 10 days!"
];

// Event listeners
searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});
locationBtn.addEventListener('click', getLocationWeather);

// Initialize
displayRecentSearches();
setRandomFunFact();
setInterval(setRandomFunFact, 30000); // Change fact every 30 seconds

// Main search function
async function handleSearch() {
    const city = cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name 🌆');
        return;
    }
    
    await fetchAndDisplayWeather(city);
}

// Get weather by geolocation
function getLocationWeather() {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const response = await fetch(
                        `https://api.openweathermap.org/data/2.5/weather?lat=${position.coords.latitude}&lon=${position.coords.longitude}&appid=${API_KEY}&units=metric`
                    );
                    const data = await response.json();
                    
                    if (!response.ok) throw new Error(data.message);
                    
                    displayWeatherData(data);
                    addToRecentCities(data.name);
                    cityInput.value = data.name;
                } catch (error) {
                    showError('Could not get weather for your location');
                }
            },
            () => {
                showError('Location access denied. Please enable location services.');
            }
        );
    } else {
        showError('Geolocation is not supported by your browser');
    }
}

// Fetch and display weather
async function fetchAndDisplayWeather(city) {
    clearWeatherInfo();
    hideError();
    showLoading();
    
    try {
        const weatherData = await fetchWeatherData(city);
        displayWeatherData(weatherData);
        addToRecentCities(city);
        cityInput.value = '';
    } catch (error) {
        showError(error.message);
    }
}

// Fetch weather data from API
async function fetchWeatherData(city) {
    const url = `${API_BASE_URL}?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('⏳ API key is still activating. Please wait 2-3 hours and try again.');
            } else if (response.status === 404) {
                throw new Error(`🌆 City "${city}" not found. Please check the spelling.`);
            } else {
                throw new Error(data.message || 'Failed to fetch weather data');
            }
        }
        
        return data;
    } catch (error) {
        if (error.name === 'TypeError') {
            throw new Error('📡 Network error. Please check your internet connection.');
        }
        throw error;
    }
}

// Display weather data
function displayWeatherData(data) {
    currentTemp = data.main.temp;
    
    const weatherIcon = getWeatherIcon(data.weather[0].main);
    const currentDate = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    const weatherHTML = `
        <div class="weather-main">
            <div class="weather-icon">${weatherIcon}</div>
            <div class="city-name">
                ${data.name}, ${data.sys.country}
                <i class="fas fa-check-circle" style="color: #4CAF50;"></i>
            </div>
            <div class="date-time">
                <i class="far fa-calendar-alt"></i> ${currentDate}
            </div>
            <div class="temperature-container">
                <span class="temperature">${Math.round(data.main.temp)}</span>
                <button class="unit-toggle" onclick="toggleUnit()">
                    °${isCelsius ? 'C' : 'F'}
                </button>
            </div>
            <div class="weather-description">
                ${data.weather[0].description}
            </div>
        </div>
        
        <div class="weather-details">
            <div class="detail-item">
                <i class="fas fa-thermometer-half"></i>
                <span class="detail-label">Feels Like</span>
                <span class="detail-value">${Math.round(data.main.feels_like)}°</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-tint"></i>
                <span class="detail-label">Humidity</span>
                <span class="detail-value">${data.main.humidity}%</span>
            </div>
            <div class="detail-item">
                <i class="fas fa-wind"></i>
                <span class="detail-label">Wind Speed</span>
                <span class="detail-value">${data.wind.speed} m/s</span>
            </div>
        </div>
        
        <div class="additional-info">
            <div class="info-item">
                <i class="fas fa-compress"></i>
                <div class="info-content">
                    <span class="info-label">Pressure</span>
                    <span class="info-value">${data.main.pressure} hPa</span>
                </div>
            </div>
            <div class="info-item">
                <i class="fas fa-eye"></i>
                <div class="info-content">
                    <span class="info-label">Visibility</span>
                    <span class="info-value">${(data.visibility / 1000).toFixed(1)} km</span>
                </div>
            </div>
            <div class="info-item">
                <i class="fas fa-sun"></i>
                <div class="info-content">
                    <span class="info-label">Sunrise</span>
                    <span class="info-value">${new Date(data.sys.sunrise * 1000).toLocaleTimeString()}</span>
                </div>
            </div>
            <div class="info-item">
                <i class="fas fa-moon"></i>
                <div class="info-content">
                    <span class="info-label">Sunset</span>
                    <span class="info-value">${new Date(data.sys.sunset * 1000).toLocaleTimeString()}</span>
                </div>
            </div>
        </div>
    `;
    
    weatherInfo.innerHTML = weatherHTML;
    updateBackgroundBasedOnWeather(data.weather[0].main, data.main.temp);
}

// Get weather icon
function getWeatherIcon(weatherMain) {
    const icons = {
        'Clear': '☀️',
        'Clouds': '☁️',
        'Rain': '🌧️',
        'Drizzle': '🌦️',
        'Thunderstorm': '⛈️',
        'Snow': '❄️',
        'Mist': '🌫️',
        'Smoke': '🌫️',
        'Haze': '🌫️',
        'Dust': '🌪️',
        'Fog': '🌫️',
        'Sand': '🌪️',
        'Ash': '🌋',
        'Squall': '🌬️',
        'Tornado': '🌪️'
    };
    
    return icons[weatherMain] || '🌈';
}

// Toggle temperature unit
function toggleUnit() {
    if (currentTemp !== null) {
        isCelsius = !isCelsius;
        const tempElement = document.querySelector('.temperature');
        if (tempElement) {
            if (isCelsius) {
                tempElement.textContent = Math.round(currentTemp);
            } else {
                tempElement.textContent = Math.round(currentTemp * 9/5 + 32);
            }
        }
    }
}

// Update background based on weather
function updateBackgroundBasedOnWeather(weather, temp) {
    const weatherApp = document.querySelector('.weather-app');
    let gradient;
    
    if (weather.includes('Clear')) {
        gradient = 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)';
    } else if (weather.includes('Clouds')) {
        gradient = 'linear-gradient(135deg, #bdc3c7 0%, #2c3e50 100%)';
    } else if (weather.includes('Rain') || weather.includes('Drizzle')) {
        gradient = 'linear-gradient(135deg, #4b79a1 0%, #283e51 100%)';
    } else if (weather.includes('Snow')) {
        gradient = 'linear-gradient(135deg, #e6e9f0 0%, #eef2f3 100%)';
    } else if (weather.includes('Thunderstorm')) {
        gradient = 'linear-gradient(135deg, #373b44 0%, #4286f4 100%)';
    } else {
        gradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
    }
    
    document.body.style.background = gradient;
}


function addToRecentCities(city) {
    if (!recentCities.includes(city)) {
        recentCities.unshift(city);
        if (recentCities.length > 5) recentCities.pop();
        localStorage.setItem('recentCities', JSON.stringify(recentCities));
        displayRecentSearches();
    }
}


function displayRecentSearches() {
    if (recentCities.length > 0) {
        recentSearches.style.display = 'block';
        recentList.innerHTML = recentCities.map(city => `
            <div class="recent-item" onclick="fetchAndDisplayWeather('${city}')">
                <i class="fas fa-history"></i>
                ${city}
            </div>
        `).join('');
    } else {
        recentSearches.style.display = 'none';
    }
}

function setRandomFunFact() {
    const randomFact = weatherFacts[Math.floor(Math.random() * weatherFacts.length)];
    funFact.innerHTML = `<i class="fas fa-lightbulb"></i> ${randomFact}`;
}


function showLoading() {
    weatherInfo.innerHTML = `
        <div class="loading">
            <div class="loading-spinner"></div>
            <p>Fetching weather data...</p>
        </div>
    `;
}

function clearWeatherInfo() {
    weatherInfo.innerHTML = '';
}


function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
    
    // Hide error after 5 seconds
    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 5000);
    
    weatherInfo.innerHTML = `
        <div class="welcome-message">
            <i class="fas fa-cloud-sun" style="color: #667eea;"></i>
            <h3>Oops! Something went wrong</h3>
            <p>Try searching again</p>
        </div>
    `;
}

// Hide error message
function hideError() {
    errorMessage.style.display = 'none';
}

// Make functions available globally
window.fetchAndDisplayWeather = fetchAndDisplayWeather;
window.toggleUnit = toggleUnit;