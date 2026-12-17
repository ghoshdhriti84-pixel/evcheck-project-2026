// ==========================================
// EVCheck - Dashboard
// Live Render Backend + SQLite Integration
// ==========================================

const API_BASE = "https://evcheck-project-2026.onrender.com";

document.addEventListener("DOMContentLoaded", loadDashboard);

async function loadDashboard() {
    const total = document.getElementById("totalAssessments");
    const average = document.getElementById("averageHealth");
    const critical = document.getElementById("criticalBatteries");
    const latest = document.getElementById("latestAssessment");
    const recent = document.getElementById("recentAssessments");

    if (!total || !average || !critical || !latest || !recent) return;

    try {
        const response = await fetch(`${API_BASE}/api/assessments`);

        if (!response.ok) {
            throw new Error("Could not connect to EVCheck backend.");
        }

        const result = await response.json();
        const assessments = Array.isArray(result)
            ? result
            : result.assessments || [];

        total.textContent = assessments.length;

        if (!assessments.length) {
            average.textContent = "--%";
            critical.textContent = "0";
            latest.textContent = "--";
            recent.textContent = "No assessments available yet.";
            return;
        }

        const healthValues = assessments
            .map(item => Number(item.health))
            .filter(value => Number.isFinite(value));

        const avg = healthValues.length
            ? healthValues.reduce((sum, value) => sum + value, 0) / healthValues.length
            : null;

        average.textContent = avg === null ? "--%" : avg.toFixed(1) + "%";

        critical.textContent = healthValues.filter(value => value < 70).length;

        latest.textContent = assessments[0].vehicle || "Unknown Vehicle";

        recent.replaceChildren();

        assessments.slice(0, 5).forEach(item => {
            const row = document.createElement("div");
            row.className = "recent-item";

            const name = document.createElement("strong");
            name.textContent = item.vehicle || "Unknown Vehicle";

            const health = document.createElement("span");
            health.textContent = Number.isFinite(Number(item.health))
                ? Number(item.health).toFixed(1) + "% Health"
                : "Health unavailable";

            const range = document.createElement("span");
            range.textContent = Number.isFinite(Number(item.estimatedRange))
                ? Number(item.estimatedRange).toFixed(1) + " km range"
                : "Range unavailable";

            row.append(name, health, range);
            recent.appendChild(row);
        });

    } catch (error) {
        console.error("Dashboard error:", error);

        total.textContent = "--";
        average.textContent = "--%";
        critical.textContent = "--";
        latest.textContent = "--";
        recent.textContent = "Backend unavailable. Please refresh later.";
    }
}