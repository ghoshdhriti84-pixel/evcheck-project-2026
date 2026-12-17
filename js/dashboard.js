
const API_BASE =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://localhost:5000"
        : "";

document.addEventListener("DOMContentLoaded", loadDashboard);

async function loadDashboard() {
    const recentContainer =
        document.getElementById("recentAssessments");

    try {
        const response = await fetch(
            `${API_BASE}/api/assessments`
        );

        if (!response.ok) {
            throw new Error("Could not load assessments");
        }

        const result = await response.json();

        const assessments = Array.isArray(result)
            ? result
            : result.assessments || result.data || [];

        updateDashboard(assessments);

    } catch (error) {
        console.error("Dashboard Error:", error);

        document.getElementById("totalAssessments").textContent = "0";
        document.getElementById("averageHealth").textContent = "--%";
        document.getElementById("criticalBatteries").textContent = "0";
        document.getElementById("latestAssessment").textContent = "--";

        recentContainer.innerHTML =
            "<p>Unable to load assessment history. Please check the backend.</p>";
    }
}

function updateDashboard(assessments) {
    const total = assessments.length;

    const getHealth = item => Number(
        item.health ??
        item.batteryHealth ??
        item.battery_health ??
        item.health_percentage
    );

    const validAssessments = assessments.filter(item =>
        Number.isFinite(getHealth(item))
    );

    const average = validAssessments.length
        ? validAssessments.reduce(
            (sum, item) => sum + getHealth(item), 0
        ) / validAssessments.length
        : null;

    const critical = validAssessments.filter(
        item => getHealth(item) < 70
    ).length;

    const latest = assessments[0];

    document.getElementById("totalAssessments").textContent = total;

    document.getElementById("averageHealth").textContent =
        average === null ? "--%" : average.toFixed(1) + "%";

    document.getElementById("criticalBatteries").textContent = critical;

    document.getElementById("latestAssessment").textContent =
        latest
            ? latest.vehicle || latest.vehicleModel || latest.vehicle_model || "Available"
            : "--";

    renderRecentAssessments(assessments);
}

function renderRecentAssessments(assessments) {
    const container = document.getElementById("recentAssessments");

    container.replaceChildren();

    if (!assessments.length) {
        container.textContent = "No assessments available yet.";
        return;
    }

    assessments.slice(0, 5).forEach(item => {
        const card = document.createElement("div");
        card.className = "recent-item";

        const vehicle = document.createElement("strong");
        vehicle.textContent =
            item.vehicle ||
            item.vehicleModel ||
            item.vehicle_model ||
            "Unknown Vehicle";

        const health = document.createElement("span");

        const value = Number(
            item.health ??
            item.batteryHealth ??
            item.battery_health ??
            item.health_percentage
        );

        health.textContent = Number.isFinite(value)
            ? value.toFixed(1) + "% Health"
            : "Health unavailable";

        card.append(vehicle, health);
        container.appendChild(card);
    });
}
