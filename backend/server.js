// ==========================================
// EVCheck - Backend Server
// Node.js + Express + SQLite
// Render Deployment Ready
// ==========================================

const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();


// ==========================================
// SERVER CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5000;

const FRONTEND_URL =
    "https://evcheck-project-2026.vercel.app";


// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors({
    origin: [
        FRONTEND_URL,
        "https://evcheck-project-2026-kqd6okdwp-dhritighosh25-1942.vercel.app",
        "https://evcheck-project.vercel.app",
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ]
}));

app.use(express.json({ limit: "1mb" }));


// ==========================================
// SQLITE DATABASE
// ==========================================

const db = new Database(
    path.join(__dirname, "evcheck.db")
);

db.pragma("journal_mode = WAL");

db.pragma("foreign_keys = ON");


// ==========================================
// CREATE ASSESSMENTS TABLE
// ==========================================

db.exec(`
    CREATE TABLE IF NOT EXISTS assessments (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        vehicle TEXT NOT NULL,

        age REAL NOT NULL,

        mileage REAL NOT NULL,

        batteryCapacity REAL NOT NULL,

        currentCapacity REAL NOT NULL,

        claimedRange REAL NOT NULL,

        driving TEXT,

        climate TEXT,

        charging TEXT,

        consumption REAL,

        health REAL NOT NULL,

        degradation REAL NOT NULL,

        estimatedRange REAL NOT NULL,

        createdAt TEXT DEFAULT CURRENT_TIMESTAMP

    );
`);


// ==========================================
// DATABASE MIGRATION
// ==========================================

const existingColumns = db.prepare(
    "PRAGMA table_info(assessments)"
).all();

const columnNames = existingColumns.map(column => column.name);

const requiredColumns = {

    driving: "TEXT",

    climate: "TEXT",

    charging: "TEXT",

    consumption: "REAL"

};

for (const [column, type] of Object.entries(requiredColumns)) {

    if (!columnNames.includes(column)) {

        db.exec(`
            ALTER TABLE assessments
            ADD COLUMN ${column} ${type}
        `);

    }

}


// ==========================================
// PREPARED DATABASE QUERIES
// ==========================================

const insertAssessment = db.prepare(`

    INSERT INTO assessments (

        vehicle,
        age,
        mileage,

        batteryCapacity,
        currentCapacity,
        claimedRange,

        driving,
        climate,
        charging,
        consumption,

        health,
        degradation,
        estimatedRange

    )

    VALUES (

        @vehicle,
        @age,
        @mileage,

        @batteryCapacity,
        @currentCapacity,
        @claimedRange,

        @driving,
        @climate,
        @charging,
        @consumption,

        @health,
        @degradation,
        @estimatedRange

    )

`);


const getAllAssessments = db.prepare(`
    SELECT *
    FROM assessments
    ORDER BY id DESC
`);


const getAssessmentById = db.prepare(`
    SELECT *
    FROM assessments
    WHERE id = ?
`);


// ==========================================
// ROOT ROUTE
// ==========================================

app.get("/", (req, res) => {

    res.json({

        success: true,

        message: "EVCheck Backend is running successfully.",

        status: "Online",

        database: "Connected"

    });

});


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

    try {

        db.prepare("SELECT 1").get();

        res.json({

            success: true,

            message: "EVCheck backend is running successfully.",

            database: "Connected"

        });

    } catch (error) {

        res.status(500).json({

            success: false,

            message: "Database connection failed."

        });

    }

});


// ==========================================
// SAVE NEW ASSESSMENT
// POST /api/assessments
// ==========================================

app.post("/api/assessments", (req, res) => {

    try {

        const {

            vehicle,
            age,
            mileage,

            batteryCapacity,
            currentCapacity,
            claimedRange,

            driving,
            climate,
            charging,
            consumption,

            health,
            degradation,
            estimatedRange

        } = req.body;


        // VALIDATION

        if (!vehicle || typeof vehicle !== "string") {

            return res.status(400).json({

                success: false,

                message: "Vehicle name is required."

            });

        }


        const numericFields = {

            age,
            mileage,
            batteryCapacity,
            currentCapacity,
            claimedRange,
            consumption,
            health,
            degradation,
            estimatedRange

        };


        for (const [field, value] of Object.entries(numericFields)) {

            if (
                value === undefined ||
                value === null ||
                value === "" ||
                !Number.isFinite(Number(value))
            ) {

                return res.status(400).json({

                    success: false,

                    message: `Invalid ${field} value.`

                });

            }

        }


        if (

            Number(age) < 0 ||
            Number(mileage) < 0 ||
            Number(batteryCapacity) <= 0 ||
            Number(currentCapacity) <= 0 ||
            Number(claimedRange) <= 0 ||
            Number(consumption) <= 0 ||
            Number(health) < 0 ||
            Number(health) > 100 ||
            Number(degradation) < 0 ||
            Number(estimatedRange) < 0

        ) {

            return res.status(400).json({

                success: false,

                message: "One or more assessment values are outside the allowed range."

            });

        }


        if (Number(currentCapacity) > Number(batteryCapacity)) {

            return res.status(400).json({

                success: false,

                message: "Current capacity cannot exceed original battery capacity."

            });

        }


        // SAVE DATABASE RECORD

        const result = insertAssessment.run({

            vehicle: vehicle.trim(),

            age: Number(age),

            mileage: Number(mileage),

            batteryCapacity: Number(batteryCapacity),

            currentCapacity: Number(currentCapacity),

            claimedRange: Number(claimedRange),

            driving: driving || "mixed",

            climate: climate || "moderate",

            charging: charging || "mixed",

            consumption: Number(consumption),

            health: Number(health),

            degradation: Number(degradation),

            estimatedRange: Number(estimatedRange)

        });


        const savedAssessment = getAssessmentById.get(
            result.lastInsertRowid
        );


        res.status(201).json({

            success: true,

            message: "Vehicle assessment saved successfully.",

            assessment: savedAssessment

        });

    } catch (error) {

        console.error("Save assessment error:", error);

        res.status(500).json({

            success: false,

            message: "Failed to save vehicle assessment."

        });

    }

});


// ==========================================
// GET ALL ASSESSMENTS
// GET /api/assessments
// ==========================================

app.get("/api/assessments", (req, res) => {

    try {

        const assessments = getAllAssessments.all();

        res.json({

            success: true,

            total: assessments.length,

            assessments: assessments

        });

    } catch (error) {

        console.error("Fetch assessments error:", error);

        res.status(500).json({

            success: false,

            message: "Could not retrieve assessments."

        });

    }

});


// ==========================================
// GET SINGLE ASSESSMENT
// GET /api/assessments/:id
// ==========================================

app.get("/api/assessments/:id", (req, res) => {

    try {

        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {

            return res.status(400).json({

                success: false,

                message: "Invalid assessment ID."

            });

        }


        const assessment = getAssessmentById.get(id);


        if (!assessment) {

            return res.status(404).json({

                success: false,

                message: "Assessment not found."

            });

        }


        res.json({

            success: true,

            assessment: assessment

        });

    } catch (error) {

        console.error("Fetch vehicle details error:", error);

        res.status(500).json({

            success: false,

            message: "Could not retrieve vehicle details."

        });

    }

});


// ==========================================
// 404 HANDLER
// ==========================================

app.use((req, res) => {

    res.status(404).json({

        success: false,

        message: "API route not found."

    });

});


// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

    console.error("Server error:", error);

    res.status(500).json({

        success: false,

        message: "Internal server error."

    });

});


// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, "0.0.0.0", () => {

    console.log("-----------------------------------");

    console.log("EVCheck Backend Started");

    console.log(`Port: ${PORT}`);

    console.log(`Health: /api/health`);

    console.log(`Assessments: /api/assessments`);

    console.log("Database: SQLite Connected");

    console.log("-----------------------------------");

});