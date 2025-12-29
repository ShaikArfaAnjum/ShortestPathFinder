/**
 * VignanRoute - Frontend JavaScript
 * Handles map visualization, API communication, and user interactions
 */

// Configuration
const CONFIG = {
  API_BASE_URL: "http://localhost:5000/api",
  MAP_CENTER: [16.442, 80.557], // Approximate coordinates for Vignan University
  MAP_ZOOM: 16,
  ANIMATION_DURATION: 1000,
}

// Campus location coordinates (latitude, longitude)
// These are approximate positions based on the campus layout
const LOCATION_COORDS = {
  "Main Gate": [16.444, 80.555],
  "A Block – Administrative Offices": [16.4445, 80.5565],
  "H Block": [16.444, 80.5575],
  Library: [16.4435, 80.5555],
  "Girls Hostels (Private)": [16.443, 80.5545],
  MHP: [16.443, 80.557],
  Zest: [16.4428, 80.5575],
  "N Block": [16.4425, 80.558],
  "Boys Hostel": [16.4423, 80.5585],
  "P Block – Pharmacy College": [16.442, 80.5575],
  "U Block": [16.4415, 80.558],
  Ground: [16.4412, 80.5585],
  "I Block": [16.441, 80.559],
  "Convocation Hall": [16.4405, 80.558],
  "Girls Hostels (College)": [16.4403, 80.5575],
  "Guest House": [16.44, 80.557],
  Garden: [16.4398, 80.5565],
  "Exit Gate": [16.4395, 80.556],
}

// Global variables
let map
const markers = {}
let pathPolyline = null
let allLocations = []

// Import Leaflet library
const L = window.L

/**
 * Initialize the application
 */
document.addEventListener("DOMContentLoaded", async () => {
  try {
    // Initialize map
    initializeMap()

    // Load locations
    await loadLocations()

    // Setup event listeners
    setupEventListeners()

    console.log("VignanRoute initialized successfully")
  } catch (error) {
    console.error("Initialization error:", error)
    showError("Failed to initialize application. Please refresh the page.")
  }
})

/**
 * Initialize Leaflet map
 */
function initializeMap() {
  // Create map centered on campus
  map = L.map("map").setView(CONFIG.MAP_CENTER, CONFIG.MAP_ZOOM)

  // Add OpenStreetMap tiles
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19,
  }).addTo(map)

  // Add all location markers
  addAllLocationMarkers()
}

/**
 * Add markers for all campus locations
 */
function addAllLocationMarkers() {
  Object.keys(LOCATION_COORDS).forEach((location) => {
    const coords = LOCATION_COORDS[location]

    // Create custom icon
    const icon = L.divIcon({
      className: "custom-marker",
      html: `
                <div style="
                    background: white;
                    padding: 8px 12px;
                    border-radius: 8px;
                    border: 2px solid #2563eb;
                    font-size: 11px;
                    font-weight: 600;
                    color: #0f172a;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                    white-space: nowrap;
                    text-align: center;
                ">
                    ${location}
                </div>
            `,
      iconSize: null,
      iconAnchor: [0, 0],
    })

    // Create marker
    const marker = L.marker(coords, { icon })
      .addTo(map)
      .bindPopup(`
                <div class="location-popup">
                    <div class="location-popup-title">${location}</div>
                    <div class="location-popup-type">Campus Location</div>
                </div>
            `)

    markers[location] = marker
  })
}

/**
 * Load all campus locations from API
 */
async function loadLocations() {
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}/locations`)
    const data = await response.json()

    if (data.success) {
      allLocations = data.locations
      populateLocationDropdowns()
    } else {
      throw new Error("Failed to load locations")
    }
  } catch (error) {
    console.error("Error loading locations:", error)
    // Fallback to predefined locations
    allLocations = Object.keys(LOCATION_COORDS)
    populateLocationDropdowns()
  }
}

/**
 * Populate start and destination dropdowns
 */
function populateLocationDropdowns() {
  const startSelect = document.getElementById("startLocation")
  const destSelect = document.getElementById("destinationLocation")

  // Clear existing options except placeholder
  startSelect.innerHTML = '<option value="">Select starting location...</option>'
  destSelect.innerHTML = '<option value="">Select destination...</option>'

  // Add location options
  allLocations.forEach((location) => {
    const startOption = new Option(location, location)
    const destOption = new Option(location, location)
    startSelect.add(startOption)
    destSelect.add(destOption)
  })
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  const routeForm = document.getElementById("routeForm")
  const clearBtn = document.getElementById("clearBtn")

  routeForm.addEventListener("submit", handleRouteSubmit)
  clearBtn.addEventListener("click", handleClearRoute)
}

/**
 * Handle route form submission
 */
async function handleRouteSubmit(event) {
  event.preventDefault()

  const startLocation = document.getElementById("startLocation").value
  const destinationLocation = document.getElementById("destinationLocation").value

  // Validate selections
  if (!startLocation || !destinationLocation) {
    showError("Please select both start and destination locations")
    return
  }

  if (startLocation === destinationLocation) {
    showError("Start and destination cannot be the same")
    return
  }

  // Show loading state
  showLoading()

  try {
    // Call API to find shortest path
    const response = await fetch(`${CONFIG.API_BASE_URL}/shortest-path`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        start: startLocation,
        destination: destinationLocation,
      }),
    })

    const data = await response.json()

    if (data.success) {
      // Display results
      displayRouteResults(data, startLocation, destinationLocation)
    } else {
      throw new Error(data.error || "Failed to find route")
    }
  } catch (error) {
    console.error("Error finding route:", error)
    showError(error.message || "Failed to calculate route. Please try again.")
  } finally {
    hideLoading()
  }
}

/**
 * Display route results on map and panel
 */
function displayRouteResults(data, start, destination) {
  const { distance, path, steps } = data

  // Update stats
  document.getElementById("totalDistance").textContent = `${distance.toLocaleString()} m`
  document.getElementById("totalSteps").textContent = steps

  // Display path steps
  displayPathSteps(path)

  // Visualize on map
  visualizeRouteOnMap(path, start, destination)

  // Show results section
  document.getElementById("resultsSection").classList.remove("hidden")
  document.getElementById("errorState").classList.add("hidden")
}

/**
 * Display step-by-step path
 */
function displayPathSteps(path) {
  const pathStepsContainer = document.getElementById("pathSteps")
  pathStepsContainer.innerHTML = ""

  path.forEach((location, index) => {
    const stepDiv = document.createElement("div")
    stepDiv.className = "path-step"

    const isLast = index === path.length - 1

    stepDiv.innerHTML = `
            <div class="step-number">${index + 1}</div>
            <div class="step-location">${location}</div>
            ${!isLast ? '<div class="step-arrow">→</div>' : ""}
        `

    pathStepsContainer.appendChild(stepDiv)
  })
}

/**
 * Visualize route on the map
 */
function visualizeRouteOnMap(path, start, destination) {
  // Clear previous path
  if (pathPolyline) {
    map.removeLayer(pathPolyline)
  }

  // Reset all markers to default style
  Object.values(markers).forEach((marker) => {
    marker.setIcon(createDefaultIcon(marker.getPopup().getContent()))
  })

  // Highlight start marker (green)
  if (markers[start]) {
    markers[start].setIcon(createHighlightIcon(start, "#10b981"))
  }

  // Highlight destination marker (orange)
  if (markers[destination]) {
    markers[destination].setIcon(createHighlightIcon(destination, "#f59e0b"))
  }

  // Draw path polyline (red)
  const pathCoords = path.map((location) => LOCATION_COORDS[location]).filter((coord) => coord !== undefined)

  if (pathCoords.length > 1) {
    pathPolyline = L.polyline(pathCoords, {
      color: "#ef4444",
      weight: 4,
      opacity: 0.8,
      dashArray: "10, 10",
      dashOffset: "0",
    }).addTo(map)

    // Animate the dash
    animateDash()

    // Fit map to show entire route
    map.fitBounds(pathPolyline.getBounds(), {
      padding: [50, 50],
    })
  }
}

/**
 * Create default marker icon
 */
function createDefaultIcon(content) {
  return L.divIcon({
    className: "custom-marker",
    html: `
            <div style="
                background: white;
                padding: 8px 12px;
                border-radius: 8px;
                border: 2px solid #2563eb;
                font-size: 11px;
                font-weight: 600;
                color: #0f172a;
                box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                white-space: nowrap;
                text-align: center;
            ">
                ${content.match(/<div class="location-popup-title">(.*?)<\/div>/)?.[1] || "Location"}
            </div>
        `,
    iconSize: null,
    iconAnchor: [0, 0],
  })
}

/**
 * Create highlighted marker icon
 */
function createHighlightIcon(location, color) {
  return L.divIcon({
    className: "custom-marker-highlight",
    html: `
            <div style="
                background: ${color};
                padding: 10px 14px;
                border-radius: 10px;
                border: 3px solid white;
                font-size: 12px;
                font-weight: 700;
                color: white;
                box-shadow: 0 4px 12px rgba(0,0,0,0.25);
                white-space: nowrap;
                text-align: center;
                animation: pulse 2s infinite;
            ">
                ${location}
            </div>
            <style>
                @keyframes pulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                }
            </style>
        `,
    iconSize: null,
    iconAnchor: [0, 0],
  })
}

/**
 * Animate the path dash
 */
function animateDash() {
  let offset = 0
  const animate = () => {
    if (pathPolyline) {
      offset -= 1
      pathPolyline.setStyle({ dashOffset: offset + "" })
      requestAnimationFrame(animate)
    }
  }
  animate()
}

/**
 * Handle clear route button
 */
function handleClearRoute() {
  // Clear form
  document.getElementById("routeForm").reset()

  // Hide results
  document.getElementById("resultsSection").classList.add("hidden")

  // Clear path from map
  if (pathPolyline) {
    map.removeLayer(pathPolyline)
    pathPolyline = null
  }

  // Reset all markers
  Object.keys(markers).forEach((location) => {
    markers[location].setIcon(createDefaultIcon(`<div class="location-popup-title">${location}</div>`))
  })

  // Reset map view
  map.setView(CONFIG.MAP_CENTER, CONFIG.MAP_ZOOM)
}

/**
 * Show loading state
 */
function showLoading() {
  document.getElementById("loadingState").classList.remove("hidden")
  document.getElementById("resultsSection").classList.add("hidden")
  document.getElementById("errorState").classList.add("hidden")
  document.getElementById("findPathBtn").disabled = true
}

/**
 * Hide loading state
 */
function hideLoading() {
  document.getElementById("loadingState").classList.add("hidden")
  document.getElementById("findPathBtn").disabled = false
}

/**
 * Show error message
 */
function showError(message) {
  document.getElementById("errorMessage").textContent = message
  document.getElementById("errorState").classList.remove("hidden")
  document.getElementById("resultsSection").classList.add("hidden")

  // Auto-hide after 5 seconds
  setTimeout(() => {
    document.getElementById("errorState").classList.add("hidden")
  }, 5000)
}
