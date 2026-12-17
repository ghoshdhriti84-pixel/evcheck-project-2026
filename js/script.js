// ==========================================
// EVCheck - Main Application
// Frontend + ML Model + Backend Integration
// Dashboard + SQLite Database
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

    formMessage.textContent =
        "Loading AI battery prediction model...";

    try {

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
// DASHBOARD ELEMENTS
// ==========================================

const totalElement =
    document.getElementById("totalAssessments");

const averageElement =
    document.getElementById("averageHealth");

const criticalElement =
    document.getElementById("criticalBatteries");

const latestElement =
    document.getElementById("latestAssessment");

const recentElement =
    document.getElementById("recentAssessments");


// ==========================================
// LOAD DASHBOARD STATISTICS
// ==========================================

async function loadDashboard() {

    if (
        !totalElement ||
        !averageElement ||
        !criticalElement ||
        !latestElement ||
        !recentElement
    ) {
        return;
    }

    try {

        const response = await fetch(
            `${BACKEND_URL}/api/assessments`
        );

        if (!response.ok) {
            throw new Error(
                "Could not load dashboard information."
            );
        }

        const data = await response.json();

        const assessments = data.assessments || [];


        // TOTAL ASSESSMENTS

        totalElement.textContent =
            assessments.length;


        // EMPTY DATABASE

        if (assessments.length === 0) {

            averageElement.textContent = "--%";

            criticalElement.textContent = "0";

            latestElement.textContent = "--";

            recentElement.replaceChildren();

            const emptyMessage = document.createElement("p");

            emptyMessage.className = "dashboard-empty";

            emptyMessage.textContent =
                "No assessments available yet. Analyse your first vehicle!";

            recentElement.appendChild(emptyMessage);

            return;

        }


        // AVERAGE BATTERY HEALTH

        const totalHealth = assessments.reduce(
            (sum, item) => {
                return sum + Number(item.health || 0);
            },
            0
        );

        const averageHealth =
            totalHealth / assessments.length;

        averageElement.textContent =
            averageHealth.toFixed(1) + "%";


        // CRITICAL BATTERIES

        const criticalCount = assessments.filter(
            item => Number(item.health) < 70
        ).length;

        criticalElement.textContent =
            criticalCount;


        // LATEST ASSESSMENT

        latestElement.textContent =
            assessments[0].vehicle || "Available";


        // RECENT ASSESSMENTS

        recentElement.replaceChildren();

        assessments.slice(0, 5).forEach(item => {

            const row = document.createElement("div");

            row.className = "recent-item";


            const vehicle = document.createElement("span");

            vehicle.textContent =
                item.vehicle || "Unknown Vehicle";


            const health = document.createElement("strong");

            health.textContent =
                Number(item.health).toFixed(1) + "% Health";


            const range = document.createElement("span");

            range.textContent =
                Number(item.estimatedRange).toFixed(1) + " km range";


            row.append(
                vehicle,
                health,
                range
            );

            recentElement.appendChild(row);

        });


    } catch (error) {

        console.error(
            "Dashboard loading error:",
            error
        );

        totalElement.textContent = "--";

        averageElement.textContent = "--%";

        criticalElement.textContent = "--";

        latestElement.textContent = "--";

        recentElement.replaceChildren();

        const errorMessage = document.createElement("p");

        errorMessage.className = "dashboard-empty";

        errorMessage.textContent =
            "Backend unavailable. Please start the EVCheck backend.";

        recentElement.appendChild(errorMessage);

    }

}


// ==========================================
// LOAD DASHBOARD WHEN PAGE OPENS
// ==========================================

loadDashboard();


// ==========================================
// SAVE ASSESSMENT TO SQLITE DATABASE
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

        health: result.health,

        degradation: result.degradation,

        estimatedRange: result.estimatedRange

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
            responseData.message ||
            "Could not save assessment."
        );

    }


    return responseData;

}


// ==========================================
// FORM SUBMISSION
// ==========================================

batteryForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        formMessage.textContent = "";


        // CHECK MODEL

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

            submitButton.textContent =
                "Analysing Battery...";

        }


        try {


            // COLLECT INPUT DATA

            const data = {

                vehicle: document.getElementById("vehicle").value.trim(),

                age: Number(
                    document.getElementById("age").value
                ),

                mileage: Number(
                    document.getElementById("mileage").value
                ),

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

                numericValues.some(
                    value => !Number.isFinite(value)
                ) ||

                data.age < 0 ||

                data.mileage < 0 ||

                data.batteryCapacity <= 0 ||

                data.currentCapacity <= 0 ||

                data.claimedRange <= 0 ||

                data.consumption <= 0

            ) {

                formMessage.textContent =
                    "Please enter valid vehicle information and positive numerical values.";

                return;

            }


            // VALIDATE BATTERY CAPACITY

            if (
                data.currentCapacity >
                data.batteryCapacity
            ) {

                formMessage.textContent =
                    "Current usable capacity cannot exceed original battery capacity.";

                return;

            }


            // RUN ML PREDICTION

            formMessage.textContent =
                "Analysing battery using the trained ML model...";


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

            document.getElementById(
                "resultVehicle"
            ).textContent =
                "Assessment for " + data.vehicle;


            // DISPLAY BATTERY HEALTH

            document.getElementById(
                "healthResult"
            ).textContent =
                Number(result.health).toFixed(1);


            document.getElementById(
                "healthStatus"
            ).textContent =
                result.healthStatus;


            document.getElementById(
                "healthBar"
            ).style.width =
                Math.max(
                    0,
                    Math.min(100, Number(result.health))
                ) + "%";


            // DISPLAY RANGE

            document.getElementById(
                "rangeResult"
            ).textContent =
                result.estimatedRange;


            // DISPLAY DEGRADATION

            document.getElementById(
                "degradationResult"
            ).textContent =
                Number(result.degradation).toFixed(1);


            // DISPLAY ADVERTISED RANGE

            document.getElementById(
                "advertisedResult"
            ).textContent =
                result.advertisedRange;


            // DISPLAY BATTERY INSIGHTS

            const insightsList =
                document.getElementById("insightsList");

            insightsList.replaceChildren();


            if (
                Array.isArray(result.insights) &&
                result.insights.length > 0
            ) {

                result.insights.forEach(function (insight) {

                    const item =
                        document.createElement("li");

                    item.textContent = insight;

                    insightsList.appendChild(item);

                });

            } else {

                const item =
                    document.createElement("li");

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

                const savedData = await saveAssessment(
                    data,
                    result
                );


                console.log(
                    "Assessment saved successfully:",
                    savedData
                );


                formMessage.textContent =
                    "Analysis complete! Vehicle assessment saved successfully.";


                // REFRESH DASHBOARD

                await loadDashboard();


            } catch (backendError) {

                console.error(
                    "Backend connection error:",
                    backendError
                );

                formMessage.textContent =
                    "Analysis complete, but assessment could not be saved. Please check the backend.";

            }


            // SCROLL TO RESULTS

            resultsSection.scrollIntoView({

                behavior: "smooth",

                block: "start"

            });


        } catch (error) {

            console.error(
                "Battery prediction error:",
                error
            );

            formMessage.textContent =
                "Prediction failed: " + error.message;

        } finally {

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent =
                    "Analyse Battery Health →";

            }

        }

    }
);


// ==========================================
// RESET FORM
// ==========================================

resetButton.addEventListener(
    "click",
    function () {

        batteryForm.reset();

        resultsSection.hidden = true;

        formMessage.textContent = "";


        document.getElementById(
            "healthBar"
        ).style.width = "0%";


        document.getElementById(
            "home"
        ).scrollIntoView({

            behavior: "smooth",

            block: "start"

        });

    }
);