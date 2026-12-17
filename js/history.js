// ==========================================
// EVCheck - Vehicle History Page
// ==========================================

const BACKEND_URL = "http://localhost:5000";

const historyList = document.getElementById(
    "vehicleHistoryList"
);

const totalAssessments = document.getElementById(
    "totalAssessments"
);

const historyMessage = document.getElementById(
    "historyMessage"
);

const vehicleDetails = document.getElementById(
    "vehicleDetails"
);

const detailsContent = document.getElementById(
    "detailsContent"
);


// ==========================================
// LOAD ALL ASSESSMENTS
// ==========================================

async function loadVehicleHistory() {

    historyMessage.textContent = "Loading saved vehicles...";

    historyList.replaceChildren();

    try {

        const response = await fetch(
            `${BACKEND_URL}/api/assessments`
        );

        if (!response.ok) {
            throw new Error("Could not load vehicle history.");
        }

        const data = await response.json();

        const assessments = data.assessments || [];

        totalAssessments.textContent = data.total ?? assessments.length;

        if (assessments.length === 0) {

            historyList.textContent =
                "No vehicle assessments saved yet. Analyse your first vehicle to get started.";

            historyMessage.textContent = "";

            return;

        }

        assessments.forEach(function (assessment, index) {

            const card = document.createElement("article");

            card.className = "vehicle-history-card";


            const number = document.createElement("span");

            number.className = "assessment-number";

            number.textContent =
                `Assessment #${index + 1}`;


            const title = document.createElement("h3");

            title.textContent = assessment.vehicle;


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


            const button = document.createElement("button");

            button.className = "view-details-button";

            button.textContent = "View Full Details";

            button.addEventListener("click", function () {

                loadVehicleDetails(assessment.id);

            });


            card.appendChild(number);

            card.appendChild(title);

            card.appendChild(health);

            card.appendChild(range);

            card.appendChild(degradation);

            card.appendChild(button);

            historyList.appendChild(card);

        });

        historyMessage.textContent =
            `${assessments.length} vehicle assessment(s) saved successfully.`;

    } catch (error) {

        console.error("History error:", error);

        historyMessage.textContent =
            "Could not connect to the backend. Please check your server.";

        historyList.textContent =
            "Vehicle history is currently unavailable.";

    }

}


// ==========================================
// LOAD ONE VEHICLE'S COMPLETE DETAILS
// ==========================================

async function loadVehicleDetails(id) {

    try {

        const response = await fetch(
            `${BACKEND_URL}/api/assessments/${id}`
        );

        if (!response.ok) {
            throw new Error("Could not load vehicle details.");
        }

        const data = await response.json();

        const vehicle = data.assessment;

        document.getElementById(
            "detailsVehicleName"
        ).textContent = vehicle.vehicle;


        detailsContent.replaceChildren();


        const fields = [

            ["Assessment ID", vehicle.id],

            ["Vehicle Name", vehicle.vehicle],

            ["Vehicle Age", vehicle.age + " years"],

            ["Distance Driven", vehicle.mileage + " km"],

            ["Original Battery Capacity", vehicle.batteryCapacity + " kWh"],

            ["Current Usable Capacity", vehicle.currentCapacity + " kWh"],

            ["Advertised Range", vehicle.claimedRange + " km"],

            ["Driving Conditions", vehicle.driving],

            ["Climate", vehicle.climate],

            ["Charging Habit", vehicle.charging],

            ["Energy Consumption", vehicle.consumption + " kWh/100 km"],

            ["Estimated Battery Health", vehicle.health + "%"],

            ["Battery Degradation", vehicle.degradation + "%"],

            ["Estimated Real-World Range", vehicle.estimatedRange + " km"],

            ["Assessment Date", vehicle.createdAt || "Not available"]

        ];


        fields.forEach(function (field) {

            const item = document.createElement("div");

            item.className = "detail-item";


            const label = document.createElement("span");

            label.textContent = field[0];


            const value = document.createElement("strong");

            value.textContent = field[1] ?? "Not available";


            item.appendChild(label);

            item.appendChild(value);

            detailsContent.appendChild(item);

        });


        vehicleDetails.hidden = false;

        vehicleDetails.scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    } catch (error) {

        console.error("Vehicle details error:", error);

        alert("Could not retrieve this vehicle's details.");

    }

}


// ==========================================
// REFRESH BUTTON
// ==========================================

document.getElementById(
    "refreshHistory"
).addEventListener("click", loadVehicleHistory);


// ==========================================
// CLOSE DETAILS
// ==========================================

document.getElementById(
    "closeDetails"
).addEventListener("click", function () {

    vehicleDetails.hidden = true;

});


// ==========================================
// INITIALIZE
// ==========================================

loadVehicleHistory();