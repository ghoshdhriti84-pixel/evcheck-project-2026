// ==========================================
// EVCheck - Vehicle History
// Live Render Backend Integration
// ==========================================

const BACKEND_URL = "https://evcheck-project-2026.onrender.com";

const historyList = document.getElementById("vehicleHistoryList");
const totalAssessments = document.getElementById("totalAssessments");
const historyMessage = document.getElementById("historyMessage");
const vehicleDetails = document.getElementById("vehicleDetails");
const detailsContent = document.getElementById("detailsContent");


// ==========================================
// LOAD ALL VEHICLE ASSESSMENTS
// ==========================================

async function loadVehicleHistory() {
    historyMessage.textContent = "Loading saved vehicles...";
    historyList.replaceChildren();

    try {
        const response = await fetch(`${BACKEND_URL}/api/assessments`);

        if (!response.ok) {
            throw new Error("Could not load vehicle history.");
        }

        const data = await response.json();
        const assessments = Array.isArray(data)
            ? data
            : data.assessments || [];

        totalAssessments.textContent = data.total ?? assessments.length;

        if (!assessments.length) {
            historyList.textContent =
                "No vehicle assessments saved yet. Analyse your first vehicle to get started.";

            historyMessage.textContent = "";
            return;
        }

        assessments.forEach((assessment, index) => {
            const card = document.createElement("article");
            card.className = "vehicle-history-card";

            const number = document.createElement("span");
            number.className = "assessment-number";
            number.textContent = `Assessment #${index + 1}`;

            const title = document.createElement("h3");
            title.textContent = assessment.vehicle || "Unknown Vehicle";

            const health = document.createElement("div");
            health.className = "history-stat";
            health.textContent =
                `Battery Health: ${Number(assessment.health).toFixed(1)}%`;

            const range = document.createElement("div");
            range.className = "history-stat";
            range.textContent =
                `Estimated Range: ${assessment.estimatedRange} km`;

            const degradation = document.createElement("div");
            degradation.className = "history-stat";
            degradation.textContent =
                `Degradation: ${Number(assessment.degradation).toFixed(1)}%`;

            const date = document.createElement("div");
            date.className = "history-stat";
            date.textContent =
                `Date: ${assessment.createdAt || "Not available"}`;

            const button = document.createElement("button");
            button.className = "view-details-button";
            button.textContent = "View Full Details";

            button.addEventListener("click", () => {
                loadVehicleDetails(assessment.id);
            });

            card.append(
                number,
                title,
                health,
                range,
                degradation,
                date,
                button
            );

            historyList.appendChild(card);
        });

        historyMessage.textContent =
            `${assessments.length} vehicle assessment(s) loaded successfully.`;

    } catch (error) {
        console.error("History loading error:", error);

        historyMessage.textContent =
            "Could not connect to the backend. Please check your server.";

        historyList.textContent =
            "Vehicle history is currently unavailable.";
    }
}


// ==========================================
// LOAD COMPLETE VEHICLE DETAILS
// ==========================================

async function loadVehicleDetails(id) {
    try {
        const response = await fetch(
            `${BACKEND_URL}/api/assessments/${encodeURIComponent(id)}`
        );

        if (!response.ok) {
            throw new Error("Could not load vehicle details.");
        }

        const data = await response.json();
        const vehicle = data.assessment;

        if (!vehicle) {
            throw new Error("Vehicle details were not found.");
        }

        document.getElementById("detailsVehicleName").textContent =
            vehicle.vehicle || "Vehicle Details";

        detailsContent.replaceChildren();

        const fields = [
            ["Assessment ID", vehicle.id],
            ["Vehicle Name", vehicle.vehicle],
            ["Vehicle Age", formatValue(vehicle.age, " years")],
            ["Distance Driven", formatValue(vehicle.mileage, " km")],
            ["Original Battery Capacity", formatValue(vehicle.batteryCapacity, " kWh")],
            ["Current Usable Capacity", formatValue(vehicle.currentCapacity, " kWh")],
            ["Advertised Range", formatValue(vehicle.claimedRange, " km")],
            ["Driving Conditions", vehicle.driving],
            ["Climate", vehicle.climate],
            ["Charging Behaviour", vehicle.charging],
            ["Energy Consumption", formatValue(vehicle.consumption, " kWh/100 km")],
            ["Estimated Battery Health", formatValue(vehicle.health, "%")],
            ["Battery Degradation", formatValue(vehicle.degradation, "%")],
            ["Estimated Real-World Range", formatValue(vehicle.estimatedRange, " km")],
            ["Assessment Date", vehicle.createdAt]
        ];

        fields.forEach(([labelText, valueText]) => {
            const item = document.createElement("div");
            item.className = "detail-item";

            const label = document.createElement("span");
            label.textContent = labelText;

            const value = document.createElement("strong");
            value.textContent = valueText ?? "Not available";

            item.append(label, value);
            detailsContent.appendChild(item);
        });

        vehicleDetails.hidden = false;

        vehicleDetails.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {
        console.error("Vehicle details error:", error);
        alert("Could not retrieve this vehicle's details. Please try again.");
    }
}


function formatValue(value, suffix = "") {
    if (value === null || value === undefined || value === "") {
        return "Not available";
    }

    return value + suffix;
}


// ==========================================
// REFRESH HISTORY
// ==========================================

document.getElementById("refreshHistory").addEventListener(
    "click",
    loadVehicleHistory
);


// ==========================================
// CLOSE DETAILS
// ==========================================

document.getElementById("closeDetails").addEventListener(
    "click",
    () => {
        vehicleDetails.hidden = true;
    }
);


// ==========================================
// INITIALIZE
// ==========================================

loadVehicleHistory();