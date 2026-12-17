// ==========================================
// EVCheck - Main Application
// ML Model + Backend Integration
// ==========================================

const BACKEND_URL = "https://evcheck-project-2026.onrender.com";

const batteryForm = document.getElementById("batteryForm");
const resultsSection = document.getElementById("results");
const formMessage = document.getElementById("formMessage");
const resetButton = document.getElementById("resetButton");

let modelReady = false;


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

async function initializeApp() {

    if (!batteryForm || !formMessage) return;

    formMessage.textContent = "Loading AI battery prediction model...";

    try {

        if (typeof loadBatteryModel !== "function") {
            throw new Error("ML model loader not found.");
        }

        await loadBatteryModel();

        modelReady = true;

        formMessage.textContent = "";

        console.log("EVCheck ML application ready!");

    } catch (error) {

        modelReady = false;

        formMessage.textContent =
            "Could not load the ML model. Please check the model files and refresh the page.";

        console.error("Initialization error:", error);

    }
}

initializeApp();


// ==========================================
// SAVE ASSESSMENT TO DATABASE
// ==========================================

async function saveAssessment(data, result) {

    const assessmentData = {

        vehicle: data.vehicle,
        age: data.age,
        mileage: data.mileage,

        batteryCapacity: data.batteryCapacity,
        currentCapacity: data.currentCapacity,
        claimedRange: data.claimedRange,

        driving: data.driving,
        climate: data.climate,
        charging: data.charging,
        consumption: data.consumption,

        health: Number(result.health),
        degradation: Number(result.degradation),
        estimatedRange: Number(result.estimatedRange)

    };

    const response = await fetch(
        `${BACKEND_URL}/api/assessments`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(assessmentData)
        }
    );

    const responseData = await response.json();

    if (!response.ok) {

        throw new Error(
            responseData.message || "Could not save assessment."
        );

    }

    return responseData;
}


// ==========================================
// FORM SUBMISSION
// ==========================================

if (batteryForm) {

    batteryForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        formMessage.textContent = "";

        if (!modelReady) {

            formMessage.textContent =
                "Please wait until the ML model finishes loading.";

            return;
        }

        const submitButton = batteryForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) {

            submitButton.disabled = true;
            submitButton.textContent = "Analysing Battery...";

        }

        try {

            // COLLECT INPUT DATA

            const data = {

                vehicle: document.getElementById("vehicle").value.trim(),

                age: Number(document.getElementById("age").value),

                mileage: Number(document.getElementById("mileage").value),

                batteryCapacity: Number(
                    document.getElementById("batteryCapacity").value
                ),

                currentCapacity: Number(
                    document.getElementById("currentCapacity").value
                ),

                claimedRange: Number(
                    document.getElementById("claimedRange").value
                ),

                driving: document.getElementById("driving").value,

                climate: document.getElementById("climate").value,

                charging: document.getElementById("charging").value,

                consumption: Number(
                    document.getElementById("consumption").value
                )

            };


            // VALIDATE INPUTS

            const numericValues = [
                data.age,
                data.mileage,
                data.batteryCapacity,
                data.currentCapacity,
                data.claimedRange,
                data.consumption
            ];

            if (
                !data.vehicle ||
                numericValues.some(value => !Number.isFinite(value)) ||
                data.age < 0 ||
                data.mileage < 0 ||
                data.batteryCapacity <= 0 ||
                data.currentCapacity <= 0 ||
                data.claimedRange <= 0 ||
                data.consumption <= 0
            ) {

                formMessage.textContent =
                    "Please enter valid vehicle information and numerical values.";

                return;
            }


            if (data.currentCapacity > data.batteryCapacity) {

                formMessage.textContent =
                    "Current usable capacity cannot exceed original battery capacity.";

                return;
            }


            // RUN ML PREDICTION

            formMessage.textContent =
                "Analysing battery using the trained ML model...";

            if (typeof estimateBattery !== "function") {
                throw new Error("Battery prediction function not found.");
            }

            const result = await estimateBattery(data);


            // VALIDATE ML OUTPUT

            if (
                !result ||
                !Number.isFinite(Number(result.health)) ||
                !Number.isFinite(Number(result.degradation)) ||
                !Number.isFinite(Number(result.estimatedRange))
            ) {

                throw new Error(
                    "The ML model returned invalid prediction results."
                );

            }


            // DISPLAY VEHICLE NAME

            document.getElementById("resultVehicle").textContent =
                "Assessment for " + data.vehicle;


            // DISPLAY BATTERY HEALTH

            document.getElementById("healthResult").textContent =
                Number(result.health).toFixed(1);

            document.getElementById("healthStatus").textContent =
                result.healthStatus || "Estimated Battery Health";

            document.getElementById("healthBar").style.width =
                Math.max(
                    0,
                    Math.min(100, Number(result.health))
                ) + "%";


            // DISPLAY RANGE

            document.getElementById("rangeResult").textContent =
                Number(result.estimatedRange).toFixed(1);


            // DISPLAY DEGRADATION

            document.getElementById("degradationResult").textContent =
                Number(result.degradation).toFixed(1);


            // DISPLAY ADVERTISED RANGE

            document.getElementById("advertisedResult").textContent =
                result.advertisedRange ?? data.claimedRange;


            // DISPLAY INSIGHTS

            const insightsList = document.getElementById("insightsList");

            insightsList.replaceChildren();

            if (
                Array.isArray(result.insights) &&
                result.insights.length > 0
            ) {

                result.insights.forEach(insight => {

                    const item = document.createElement("li");

                    item.textContent = insight;

                    insightsList.appendChild(item);

                });

            } else {

                const item = document.createElement("li");

                item.textContent =
                    "No additional insights are available.";

                insightsList.appendChild(item);

            }


            // SHOW RESULTS

            resultsSection.hidden = false;


            // SAVE TO DATABASE

            formMessage.textContent =
                "Saving vehicle assessment to database...";

            try {

                const savedData = await saveAssessment(data, result);

                console.log(
                    "Assessment saved successfully:",
                    savedData
                );

                formMessage.textContent =
                    "Analysis complete! Assessment saved successfully.";

                // REFRESH DASHBOARD

                if (typeof loadDashboard === "function") {
                    await loadDashboard();
                }

            } catch (backendError) {

                console.error("Backend error:", backendError);

                formMessage.textContent =
                    "Analysis complete, but assessment could not be saved. Please check the backend.";

            }


            // SCROLL TO RESULTS

            resultsSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {

            console.error("Battery prediction error:", error);

            formMessage.textContent =
                "Prediction failed: " + error.message;

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent =
                    "Analyse Battery Health →";

            }

        }

    });

}


// ==========================================
// RESET FORM
// ==========================================

if (resetButton) {

    resetButton.addEventListener("click", function () {

        batteryForm.reset();

        resultsSection.hidden = true;

        formMessage.textContent = "";

        document.getElementById("healthBar").style.width = "0%";

        document.getElementById("home").scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

}