// DisasterAlert India - Main JavaScript File

class DisasterAlertSystem {
    constructor() {
        this.map = null;
        this.userLocation = { lat: 28.6139, lng: 77.2090 }; // Default to Delhi
        this.userMarker = null;
        this.alerts = [];
        this.reports = [];
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.getUserLocation();
        this.initializeMap();
        await this.loadAlerts();
        this.loadEmergencyInstructions();
        this.setupStateContacts();
        this.startLocationUpdates();
    }

    setupEventListeners() {
        // Mobile menu toggle
        document.getElementById('mobileMenuBtn').addEventListener('click', () => {
            const mobileMenu = document.getElementById('mobileMenu');
            mobileMenu.classList.toggle('hidden');
        });

        // Location refresh
        document.getElementById('refreshLocation').addEventListener('click', () => {
            this.getUserLocation();
        });

        // Map controls
        document.getElementById('myLocationBtn').addEventListener('click', () => {
            this.centerMapOnUser();
        });

        document.getElementById('satelliteView').addEventListener('click', () => {
            this.toggleSatelliteView();
        });

        // Alert filters
        document.getElementById('filterAll').addEventListener('click', () => this.filterAlerts('all'));
        document.getElementById('filterHigh').addEventListener('click', () => this.filterAlerts('high'));
        document.getElementById('filterMedium').addEventListener('click', () => this.filterAlerts('medium'));
        document.getElementById('filterLow').addEventListener('click', () => this.filterAlerts('low'));

        // Report form
        document.getElementById('reportForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.submitReport();
        });

        document.getElementById('useCurrentLocation').addEventListener('click', () => {
            document.getElementById('reportLocation').value = this.formatLocation(this.userLocation);
        });

        // State selector
        document.getElementById('stateSelector').addEventListener('change', (e) => {
            this.showStateContacts(e.target.value);
        });

        // Modal controls
        document.getElementById('closeModal').addEventListener('click', () => {
            document.getElementById('instructionsModal').classList.add('hidden');
        });

        document.getElementById('closeBanner').addEventListener('click', () => {
            document.getElementById('emergencyBanner').classList.add('hidden');
        });

        // Smooth scrolling for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        });
    }

    async getUserLocation() {
        const locationElement = document.getElementById('currentLocation');
        
        if (!navigator.geolocation) {
            locationElement.textContent = 'Geolocation not supported';
            return;
        }

        try {
            locationElement.textContent = 'Getting location...';
            
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 300000
                });
            });

            this.userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };

            // Reverse geocoding to get location name
            try {
                const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${this.userLocation.lat}&longitude=${this.userLocation.lng}&localityLanguage=en`);
                const data = await response.json();
                locationElement.textContent = `${data.city || data.locality || 'Unknown'}, ${data.principalSubdivision || data.countryName}`;
            } catch (error) {
                locationElement.textContent = `${this.userLocation.lat.toFixed(4)}, ${this.userLocation.lng.toFixed(4)}`;
            }

            if (this.map) {
                this.updateUserMarker();
                this.checkNearbyAlerts();
            }

        } catch (error) {
            console.error('Error getting location:', error);
            locationElement.textContent = 'Location access denied';
        }
    }

    initializeMap() {
        // Initialize the map centered on India
        this.map = L.map('mapContainer').setView([20.5937, 78.9629], 5);

        // Add tile layer
        this.baseTileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        // Add satellite layer (initially hidden)
        this.satelliteTileLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles © Esri'
        });

        this.updateUserMarker();
        this.loadDisasterMarkers();

        // Map click event
        this.map.on('click', (e) => {
            this.showLocationInfo(e.latlng);
        });
    }

    updateUserMarker() {
        if (this.userMarker) {
            this.map.removeLayer(this.userMarker);
        }

        const userIcon = L.divIcon({
            html: '<i class="fas fa-user-circle text-blue-500 text-2xl"></i>',
            iconSize: [25, 25],
            className: 'user-location-marker'
        });

        this.userMarker = L.marker([this.userLocation.lat, this.userLocation.lng], {
            icon: userIcon
        }).addTo(this.map);

        this.userMarker.bindPopup(`
            <div class="text-center">
                <strong>Your Location</strong><br>
                <small>${this.userLocation.lat.toFixed(4)}, ${this.userLocation.lng.toFixed(4)}</small>
            </div>
        `);
    }

    centerMapOnUser() {
        if (this.map && this.userLocation) {
            this.map.setView([this.userLocation.lat, this.userLocation.lng], 12);
        }
    }

    toggleSatelliteView() {
        const btn = document.getElementById('satelliteView');
        
        if (this.map.hasLayer(this.satelliteTileLayer)) {
            this.map.removeLayer(this.satelliteTileLayer);
            this.map.addLayer(this.baseTileLayer);
            btn.innerHTML = '<i class="fas fa-satellite mr-1"></i> Satellite';
        } else {
            this.map.removeLayer(this.baseTileLayer);
            this.map.addLayer(this.satelliteTileLayer);
            btn.innerHTML = '<i class="fas fa-map mr-1"></i> Map';
        }
    }

    async loadAlerts() {
        // Simulate loading alerts - in real app, this would fetch from API
        this.alerts = [
            {
                id: 1,
                type: 'cyclone',
                title: 'Cyclone Warning - Odisha Coast',
                description: 'Severe cyclonic storm approaching Odisha coast. Wind speeds up to 120 kmph expected.',
                severity: 'high',
                location: { lat: 20.2961, lng: 85.8245 },
                area: 'Bhubaneswar, Odisha',
                timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
                instructions: 'Move to safe shelter, avoid coastal areas, stock emergency supplies.'
            },
            {
                id: 2,
                type: 'flood',
                title: 'Flood Alert - Kerala Districts',
                description: 'Heavy rainfall causing flooding in multiple Kerala districts. Water levels rising.',
                severity: 'medium',
                location: { lat: 10.8505, lng: 76.2711 },
                area: 'Kochi, Kerala',
                timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
                instructions: 'Avoid travel, move to higher ground if in low-lying areas.'
            },
            {
                id: 3,
                type: 'earthquake',
                title: 'Earthquake Tremors - Delhi NCR',
                description: 'Mild earthquake tremors felt across Delhi NCR region. Magnitude 4.2.',
                severity: 'low',
                location: { lat: 28.6139, lng: 77.2090 },
                area: 'New Delhi',
                timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
                instructions: 'Stay calm, no immediate danger. Check for any structural damage.'
            },
            {
                id: 4,
                type: 'heatwave',
                title: 'Heat Wave Warning - Rajasthan',
                description: 'Extreme heat wave conditions. Temperature expected to reach 48°C.',
                severity: 'high',
                location: { lat: 26.9124, lng: 75.7873 },
                area: 'Jaipur, Rajasthan',
                timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
                instructions: 'Stay indoors during peak hours, drink plenty of water, avoid outdoor activities.'
            }
        ];

        this.renderAlerts();
        this.checkNearbyAlerts();
    }

    renderAlerts(filter = 'all') {
        const alertsList = document.getElementById('alertsList');
        let filteredAlerts = this.alerts;

        if (filter !== 'all') {
            filteredAlerts = this.alerts.filter(alert => alert.severity === filter);
        }

        if (filteredAlerts.length === 0) {
            alertsList.innerHTML = '<div class="text-center py-8 text-gray-500">No alerts found for the selected filter.</div>';
            return;
        }

        alertsList.innerHTML = filteredAlerts.map(alert => `
            <div class="alert-card border-l-4 ${this.getSeverityColor(alert.severity)} bg-white p-4 rounded-lg shadow-sm">
                <div class="flex justify-between items-start mb-2">
                    <div class="flex items-center">
                        <i class="fas ${this.getDisasterIcon(alert.type)} text-2xl mr-3 ${this.getSeverityTextColor(alert.severity)}"></i>
                        <div>
                            <h3 class="font-bold text-lg">${alert.title}</h3>
                            <p class="text-sm text-gray-600">${alert.area} • ${this.formatTime(alert.timestamp)}</p>
                        </div>
                    </div>
                    <span class="px-2 py-1 text-xs font-medium rounded ${this.getSeverityBadge(alert.severity)}">
                        ${alert.severity.toUpperCase()}
                    </span>
                </div>
                <p class="text-gray-700 mb-3">${alert.description}</p>
                <div class="bg-blue-50 p-3 rounded mb-3">
                    <strong class="text-blue-800">Safety Instructions:</strong>
                    <p class="text-blue-700 text-sm mt-1">${alert.instructions}</p>
                </div>
                <div class="flex justify-between items-center">
                    <button onclick="disasterAlert.showOnMap(${alert.location.lat}, ${alert.location.lng})" 
                            class="text-blue-600 hover:text-blue-800 text-sm">
                        <i class="fas fa-map-marker-alt mr-1"></i> Show on Map
                    </button>
                    <button onclick="disasterAlert.shareAlert(${alert.id})" 
                            class="text-green-600 hover:text-green-800 text-sm">
                        <i class="fas fa-share mr-1"></i> Share Alert
                    </button>
                </div>
            </div>
        `).join('');
    }

    loadDisasterMarkers() {
        this.alerts.forEach(alert => {
            const icon = L.divIcon({
                html: `<i class="fas ${this.getDisasterIcon(alert.type)} ${this.getSeverityTextColor(alert.severity)} text-xl"></i>`,
                iconSize: [25, 25],
                className: 'disaster-marker'
            });

            const marker = L.marker([alert.location.lat, alert.location.lng], { icon }).addTo(this.map);
            
            marker.bindPopup(`
                <div class="max-w-xs">
                    <h4 class="font-bold mb-2">${alert.title}</h4>
                    <p class="text-sm mb-2">${alert.description}</p>
                    <div class="text-xs text-gray-600">
                        <strong>Severity:</strong> <span class="${this.getSeverityTextColor(alert.severity)}">${alert.severity.toUpperCase()}</span><br>
                        <strong>Time:</strong> ${this.formatTime(alert.timestamp)}
                    </div>
                </div>
            `);
        });
    }

    checkNearbyAlerts() {
        const nearbyAlerts = this.alerts.filter(alert => {
            const distance = this.calculateDistance(
                this.userLocation.lat, this.userLocation.lng,
                alert.location.lat, alert.location.lng
            );
            return distance < 100; // Within 100km
        });

        if (nearbyAlerts.length > 0 && nearbyAlerts.some(alert => alert.severity === 'high')) {
            const highSeverityAlert = nearbyAlerts.find(alert => alert.severity === 'high');
            this.showEmergencyBanner(highSeverityAlert.title);
        }
    }

    showEmergencyBanner(message) {
        document.getElementById('alertMessage').textContent = message;
        document.getElementById('emergencyBanner').classList.remove('hidden');
    }

    calculateDistance(lat1, lng1, lat2, lng2) {
        const R = 6371; // Earth's radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                  Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                  Math.sin(dLng/2) * Math.sin(dLng/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c;
    }

    filterAlerts(severity) {
        // Update active filter button
        document.querySelectorAll('[id^="filter"]').forEach(btn => {
            btn.classList.remove('bg-gray-800');
            btn.classList.add('bg-gray-200');
        });
        
        const activeBtn = document.getElementById(`filter${severity.charAt(0).toUpperCase() + severity.slice(1)}`);
        if (activeBtn) {
            activeBtn.classList.remove('bg-gray-200');
            activeBtn.classList.add('bg-gray-800');
        }

        this.renderAlerts(severity);
    }

    async submitReport() {
        const formData = {
            type: document.getElementById('disasterType').value,
            severity: document.getElementById('severityLevel').value,
            location: document.getElementById('reportLocation').value || this.formatLocation(this.userLocation),
            description: document.getElementById('reportDescription').value,
            contact: document.getElementById('reportContact').value,
            timestamp: new Date(),
            coordinates: this.userLocation
        };

        if (!formData.type || !formData.severity || !formData.description) {
            alert('Please fill in all required fields.');
            return;
        }

        // Simulate API submission
        try {
            console.log('Submitting report:', formData);
            
            // Add to local reports array
            this.reports.push({
                id: Date.now(),
                ...formData
            });

            // Show success message
            alert('Report submitted successfully! Thank you for helping keep your community informed.');
            
            // Reset form
            document.getElementById('reportForm').reset();
            
            // Add marker to map
            this.addReportMarker(formData);

        } catch (error) {
            console.error('Error submitting report:', error);
            alert('Error submitting report. Please try again.');
        }
    }

    addReportMarker(report) {
        const icon = L.divIcon({
            html: '<i class="fas fa-user-edit text-orange-500 text-lg"></i>',
            iconSize: [20, 20],
            className: 'user-report-marker'
        });

        const marker = L.marker([report.coordinates.lat, report.coordinates.lng], { icon }).addTo(this.map);
        
        marker.bindPopup(`
            <div class="max-w-xs">
                <h4 class="font-bold mb-2">User Report: ${report.type.toUpperCase()}</h4>
                <p class="text-sm mb-2">${report.description}</p>
                <div class="text-xs text-gray-600">
                    <strong>Severity:</strong> ${report.severity.toUpperCase()}<br>
                    <strong>Location:</strong> ${report.location}<br>
                    <strong>Reported:</strong> ${this.formatTime(report.timestamp)}
                </div>
            </div>
        `);
    }

    showOnMap(lat, lng) {
        this.map.setView([lat, lng], 10);
    }

    shareAlert(alertId) {
        const alert = this.alerts.find(a => a.id === alertId);
        if (alert) {
            const text = `🚨 ${alert.title}\n\n${alert.description}\n\n📍 ${alert.area}\n⚠️ Severity: ${alert.severity.toUpperCase()}\n\n#DisasterAlert #StaySafe`;
            
            if (navigator.share) {
                navigator.share({
                    title: alert.title,
                    text: text,
                    url: window.location.href
                });
            } else {
                // Fallback: copy to clipboard
                navigator.clipboard.writeText(text).then(() => {
                    alert('Alert details copied to clipboard!');
                });
            }
        }
    }

    showLocationInfo(latlng) {
        // Show popup with location coordinates and option to get more info
        const popup = L.popup()
            .setLatLng(latlng)
            .setContent(`
                <div class="text-center">
                    <strong>Location Info</strong><br>
                    <small>Lat: ${latlng.lat.toFixed(4)}, Lng: ${latlng.lng.toFixed(4)}</small><br>
                    <button onclick="disasterAlert.getLocationAlerts(${latlng.lat}, ${latlng.lng})" 
                            class="mt-2 bg-blue-500 text-white px-3 py-1 rounded text-sm">
                        Check Alerts Here
                    </button>
                </div>
            `)
            .openOn(this.map);
    }

    getLocationAlerts(lat, lng) {
        const nearbyAlerts = this.alerts.filter(alert => {
            const distance = this.calculateDistance(lat, lng, alert.location.lat, alert.location.lng);
            return distance < 50; // Within 50km
        });

        if (nearbyAlerts.length === 0) {
            alert('No active alerts found within 50km of this location.');
        } else {
            const alertList = nearbyAlerts.map(alert => 
                `• ${alert.title} (${alert.severity.toUpperCase()})`
            ).join('\n');
            alert(`Active alerts near this location:\n\n${alertList}`);
        }
    }

    setupStateContacts() {
        this.stateContacts = {
            delhi: {
                name: 'Delhi',
                contacts: [
                    { service: 'Delhi Police Control Room', number: '100' },
                    { service: 'Delhi Fire Service', number: '101' },
                    { service: 'Delhi Disaster Management', number: '011-23070728' },
                    { service: 'Delhi Flood Helpline', number: '1077' }
                ]
            },
            mumbai: {
                name: 'Mumbai',
                contacts: [
                    { service: 'Mumbai Police', number: '100' },
                    { service: 'Mumbai Fire Brigade', number: '101' },
                    { service: 'Disaster Management BMC', number: '022-22694725' },
                    { service: 'Mumbai Flood Helpline', number: '1916' }
                ]
            },
            bengaluru: {
                name: 'Bengaluru',
                contacts: [
                    { service: 'Bengaluru Police', number: '100' },
                    { service: 'Bengaluru Fire Service', number: '101' },
                    { service: 'BBMP Disaster Management', number: '080-22221188' },
                    { service: 'Karnataka State Helpline', number: '104' }
                ]
            },
            chennai: {
                name: 'Chennai',
                contacts: [
                    { service: 'Chennai Police', number: '100' },
                    { service: 'Chennai Fire Service', number: '101' },
                    { service: 'Chennai Corporation', number: '044-25619677' },
                    { service: 'Tamil Nadu Disaster Helpline', number: '1070' }
                ]
            },
            kolkata: {
                name: 'Kolkata',
                contacts: [
                    { service: 'Kolkata Police', number: '100' },
                    { service: 'Kolkata Fire Service', number: '101' },
                    { service: 'KMC Disaster Management', number: '033-22860855' },
                    { service: 'West Bengal Helpline', number: '1070' }
                ]
            },
            hyderabad: {
                name: 'Hyderabad',
                contacts: [
                    { service: 'Hyderabad Police', number: '100' },
                    { service: 'Hyderabad Fire Service', number: '101' },
                    { service: 'GHMC Emergency', number: '040-21111111' },
                    { service: 'Telangana Disaster Helpline', number: '1070' }
                ]
            }
        };
    }

    showStateContacts(stateKey) {
        const contactsDiv = document.getElementById('stateContacts');
        
        if (!stateKey) {
            contactsDiv.innerHTML = 'Select a state to view local emergency contacts';
            return;
        }

        const state = this.stateContacts[stateKey];
        if (!state) {
            contactsDiv.innerHTML = 'State information not available';
            return;
        }

        contactsDiv.innerHTML = `
            <h4 class="font-bold mb-3">${state.name} Emergency Contacts</h4>
            <div class="space-y-2">
                ${state.contacts.map(contact => `
                    <div class="flex justify-between items-center">
                        <span class="text-sm">${contact.service}</span>
                        <a href="tel:${contact.number}" class="bg-blue-500 text-white px-2 py-1 rounded text-xs">
                            ${contact.number}
                        </a>
                    </div>
                `).join('')}
            </div>
        `;
    }

    loadEmergencyInstructions() {
        this.instructions = {
            earthquake: {
                title: 'Earthquake Safety Instructions',
                before: [
                    'Secure heavy items that could fall',
                    'Know safe spots in each room (under sturdy tables)',
                    'Keep emergency kit ready',
                    'Practice Drop, Cover, and Hold On'
                ],
                during: [
                    'DROP to hands and knees immediately',
                    'Take COVER under a sturdy table or against an interior wall',
                    'HOLD ON to your shelter and protect your head and neck',
                    'Stay where you are until shaking stops',
                    'If outdoors, move away from buildings and power lines'
                ],
                after: [
                    'Check for injuries and provide first aid if needed',
                    'Check for hazards (gas leaks, electrical damage)',
                    'Be prepared for aftershocks',
                    'Use phones only for emergencies',
                    'Stay out of damaged buildings'
                ]
            },
            flood: {
                title: 'Flood Safety Instructions',
                before: [
                    'Move to higher ground immediately',
                    'Avoid walking or driving through flood waters',
                    'Keep emergency supplies ready',
                    'Monitor weather alerts and evacuation orders'
                ],
                during: [
                    'Never walk through moving water deeper than 6 inches',
                    'Never drive through flooded roads',
                    'If trapped in a building, go to the highest level',
                    'Signal for help if needed',
                    'Stay away from electrical equipment if standing in water'
                ],
                after: [
                    'Return home only when authorities say it is safe',
                    'Avoid flood water as it may be contaminated',
                    'Check for structural damage before entering buildings',
                    'Take photos of damage for insurance claims',
                    'Clean and disinfect everything that got wet'
                ]
            },
            cyclone: {
                title: 'Cyclone Safety Instructions',
                before: [
                    'Secure outdoor objects or bring them inside',
                    'Board up windows with plywood',
                    'Stock up on emergency supplies',
                    'Charge electronic devices',
                    'Know your evacuation zone and route'
                ],
                during: [
                    'Stay indoors and away from windows',
                    'Go to the lowest floor and stay in an interior room',
                    'Avoid using electrical equipment',
                    'Listen to emergency broadcasts',
                    'Do not go outside during the eye of the storm'
                ],
                after: [
                    'Wait for official all-clear before going outside',
                    'Watch for fallen power lines and debris',
                    'Avoid driving until roads are clear',
                    'Be careful with generators (use outdoors only)',
                    'Document damage with photos'
                ]
            },
            fire: {
                title: 'Fire Safety Instructions',
                before: [
                    'Install smoke detectors and check batteries regularly',
                    'Plan and practice escape routes',
                    'Keep fire extinguishers accessible',
                    'Store flammable materials safely'
                ],
                during: [
                    'Get out immediately and stay out',
                    'Crawl low under smoke',
                    'Feel doors before opening (if hot, use another exit)',
                    'Call 101 from outside the building',
                    'Never use elevators during a fire'
                ],
                after: [
                    'Do not re-enter until fire officials say it is safe',
                    'Watch for structural damage',
                    'Be careful of smoke damage and ash',
                    'Contact insurance company',
                    'Seek medical attention for smoke inhalation'
                ]
            },
            landslide: {
                title: 'Landslide Safety Instructions',
                before: [
                    'Learn about landslide risk in your area',
                    'Monitor weather conditions',
                    'Watch for warning signs (tilting trees, cracked ground)',
                    'Have an evacuation plan'
                ],
                during: [
                    'Move away from the path of a landslide quickly',
                    'Run to the nearest high ground perpendicular to its path',
                    'Avoid river valleys and low-lying areas',
                    'Curl into a tight ball if escape is not possible'
                ],
                after: [
                    'Stay away from the slide area',
                    'Check for injured persons without entering slide area',
                    'Watch for flooding which may occur after landslides',
                    'Report broken utility lines',
                    'Replanting vegetation can help prevent future slides'
                ]
            },
            heatwave: {
                title: 'Heat Wave Safety Instructions',
                before: [
                    'Stay informed about weather forecasts',
                    'Prepare cooling strategies',
                    'Stock up on water and electrolytes',
                    'Check on elderly neighbors and relatives'
                ],
                during: [
                    'Stay indoors during peak heat hours (10 AM - 4 PM)',
                    'Drink plenty of water regularly',
                    'Wear loose, light-colored clothing',
                    'Take cool showers or use wet towels',
                    'Avoid strenuous outdoor activities'
                ],
                after: [
                    'Continue hydration even after heat subsides',
                    'Monitor for heat exhaustion symptoms',
                    'Check on vulnerable community members',
                    'Learn signs of heat-related illness for future events'
                ]
            }
        };
    }

    startLocationUpdates() {
        // Update location every 5 minutes
        setInterval(() => {
            this.getUserLocation();
        }, 5 * 60 * 1000);
    }

    formatTime(date) {
        const now = new Date();
        const diff = now - date;
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        if (hours === 0) {
            return `${minutes}m ago`;
        } else if (hours < 24) {
            return `${hours}h ${minutes}m ago`;
        } else {
            return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
        }
    }

    formatLocation(location) {
        return `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;
    }

    getSeverityColor(severity) {
        switch (severity) {
            case 'high': return 'border-red-500';
            case 'medium': return 'border-yellow-500';
            case 'low': return 'border-green-500';
            default: return 'border-gray-300';
        }
    }

    getSeverityTextColor(severity) {
        switch (severity) {
            case 'high': return 'text-red-500';
            case 'medium': return 'text-yellow-500';
            case 'low': return 'text-green-500';
            default: return 'text-gray-500';
        }
    }

    getSeverityBadge(severity) {
        switch (severity) {
            case 'high': return 'bg-red-100 text-red-800';
            case 'medium': return 'bg-yellow-100 text-yellow-800';
            case 'low': return 'bg-green-100 text-green-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    }

    getDisasterIcon(type) {
        switch (type) {
            case 'earthquake': return 'fa-mountain';
            case 'flood': return 'fa-water';
            case 'cyclone': return 'fa-wind';
            case 'fire': return 'fa-fire';
            case 'landslide': return 'fa-mountain';
            case 'heatwave': return 'fa-thermometer-full';
            case 'tsunami': return 'fa-water';
            case 'drought': return 'fa-sun';
            default: return 'fa-exclamation-triangle';
        }
    }
}

// Global function for instruction modal
function showInstructions(disasterType) {
    const modal = document.getElementById('instructionsModal');
    const title = document.getElementById('modalTitle');
    const content = document.getElementById('modalContent');
    
    const instructions = disasterAlert.instructions[disasterType];
    
    if (!instructions) {
        alert('Instructions not available for this disaster type.');
        return;
    }
    
    title.textContent = instructions.title;
    
    content.innerHTML = `
        <div class="space-y-6">
            <div>
                <h4 class="font-bold text-lg text-blue-600 mb-3">Before ${disasterType.charAt(0).toUpperCase() + disasterType.slice(1)}</h4>
                <ul class="list-disc list-inside space-y-2">
                    ${instructions.before.map(item => `<li>${item}</li>`).join('')}
                </ul>
            </div>
            
            <div>
                <h4 class="font-bold text-lg text-red-600 mb-3">During ${disasterType.charAt(0).toUpperCase() + disasterType.slice(1)}</h4>
                <ul class="list-disc list-inside space-y-2">
                    ${instructions.during.map(item => `<li>${item}</li>`).join('')}
                </ul>
            </div>
            
            <div>
                <h4 class="font-bold text-lg text-green-600 mb-3">After ${disasterType.charAt(0).toUpperCase() + disasterType.slice(1)}</h4>
                <ul class="list-disc list-inside space-y-2">
                    ${instructions.after.map(item => `<li>${item}</li>`).join('')}
                </ul>
            </div>
            
            <div class="bg-red-50 p-4 rounded-lg">
                <p class="text-red-800 font-medium">
                    <i class="fas fa-exclamation-triangle mr-2"></i>
                    Emergency Contact: In case of immediate danger, call 100 (Police) or 108 (Medical Emergency)
                </p>
            </div>
        </div>
    `;
    
    modal.classList.remove('hidden');
}

// Initialize the disaster alert system when page loads
let disasterAlert;
document.addEventListener('DOMContentLoaded', () => {
    disasterAlert = new DisasterAlertSystem();
});

// Service Worker registration for offline functionality
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered: ', registration))
            .catch(registrationError => console.log('SW registration failed: ', registrationError));
    });
}