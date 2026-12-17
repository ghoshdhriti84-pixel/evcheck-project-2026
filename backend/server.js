// ==========================================
// EVCheck - Backend with Complete Vehicle History
// Node.js + Express + SQLite
// ==========================================

const express = require("express");
const cors = require("cors");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;


// ==========================================
// DATABASE CONNECTION
// ==========================================

const db = new Database(
    path.join(__dirname, "evcheck.db")
);

db.pragma("journal_mode = WAL");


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

        health REAL NOT NULL,

        degradation REAL NOT NULL,

        estimatedRange REAL NOT NULL,

        createdAt TEXT DEFAULT CURRENT_TIMESTAMP

    );
`);


// ==========================================
// DATABASE MIGRATION
// Add missing vehicle details columns
// without deleting existing records
// ==========================================

const existingColumns = db.prepare(
    "PRAGMA table_info(assessments)"
).all();

const existingColumnNames = existingColumns.map(
    column => column.name
);

const newColumns = {

    driving: "TEXT DEFAULT 'mixed'",

    climate: "TEXT DEFAULT 'moderate'",

    charging: "TEXT DEFAULT 'mixed'",

    consumption: "REAL DEFAULT 15"

};

for (const [columnName, columnType] of Object.entries(newColumns)) {

    if (!existingColumnNames.includes(columnName)) {

        db.exec(`
            ALTER TABLE assessments
            ADD COLUMN ${columnName} ${columnType}
        `);

    }

}


// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());

app.use(express.json());


// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {

    res.json({

        application: "EVCheck",

        message: "Welcome to EVCheck Backend API",

        status: "Running",

        database: "Connected"

    });

});


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

    res.json({

        success: true,

        message: "EVCheck backend is running successfully.",

        database: "Connected"

    });

});


// ==========================================
// SAVE COMPLETE VEHICLE ASSESSMENT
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


        // Validate vehicle name

        if (
            typeof vehicle !== "string" ||
            !vehicle.trim()
        ) {

            return res.status(400).json({

                success: false,

                message: "Vehicle name is required."

            });

        }


        // Validate numeric values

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

                    message: `Valid ${field} is required.`

                });

            }

        }


        // Validate numeric limits

        if (

            Number(age) < 0 ||

            Number(mileage) < 0 ||

            Number(batteryCapacity) <= 0 ||

            Number(currentCapacity) <= 0 ||

            Number(currentCapacity) > Number(batteryCapacity) ||

            Number(claimedRange) <= 0 ||

            Number(consumption) <= 0 ||

            Number(health) < 0 ||

            Number(health) > 100 ||

            Number(degradation) < 0 ||

            Number(estimatedRange) < 0

        ) {

            return res.status(400).json({

                success: false,

                message: "One or more values are outside valid limits."

            });

        }


        // Validate driving conditions

        const validDriving = [
            "mixed",
            "city",
            "highway"
        ];

        const validClimate = [
            "moderate",
            "hot",
            "cold"
        ];

        const validCharging = [
            "mixed",
            "regular",
            "frequent"
        ];


        const selectedDriving = driving || "mixed";

        const selectedClimate = climate || "moderate";

        const selectedCharging = charging || "mixed";


        if (

            !validDriving.includes(selectedDriving) ||

            !validClimate.includes(selectedClimate) ||

            !validCharging.includes(selectedCharging)

        ) {

            return res.status(400).json({

                success: false,

                message: "Invalid driving, climate or charging selection."

            });

        }


        // Save complete assessment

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

            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

        `);


        const result = insertAssessment.run(

            vehicle.trim(),

            Number(age),

            Number(mileage),

            Number(batteryCapacity),

            Number(currentCapacity),

            Number(claimedRange),

            selectedDriving,

            selectedClimate,

            selectedCharging,

            Number(consumption),

            Number(health),

            Number(degradation),

            Number(estimatedRange)

        );


        // Retrieve saved assessment

        const assessment = db.prepare(`

            SELECT * FROM assessments
            WHERE id = ?

        `).get(result.lastInsertRowid);


        res.status(201).json({

            success: true,

            message: "Complete vehicle assessment saved successfully.",

            assessment: assessment

        });


    } catch (error) {

        console.error("Assessment error:", error);

        res.status(500).json({

            success: false,

            message: "Could not save vehicle assessment."

        });

    }

});


// ==========================================
// GET ALL VEHICLE HISTORY
// ==========================================

app.get("/api/assessments", (req, res) => {

    try {

        const assessments = db.prepare(`

            SELECT *
            FROM assessments
            ORDER BY id DESC

        `).all();


        res.json({

            success: true,

            total: assessments.length,

            assessments: assessments

        });

    } catch (error) {

        console.error("History error:", error);

        res.status(500).json({

            success: false,

            message: "Could not retrieve vehicle history."

        });

    }

});


// ==========================================
// GET ONE VEHICLE'S COMPLETE DETAILS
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


        const assessment = db.prepare(`

            SELECT *
            FROM assessments
            WHERE id = ?

        `).get(id);


        if (!assessment) {

            return res.status(404).json({

                success: false,

                message: "Vehicle assessment not found."

            });

        }


        res.json({

            success: true,

            assessment: assessment

        });


    } catch (error) {

        console.error("Vehicle details error:", error);

        res.status(500).json({

            success: false,

            message: "Could not retrieve vehicle details."

        });

    }

});


// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {

    console.log("-----------------------------------");

    console.log("EVCheck Backend Started");

    console.log(`Server: http://localhost:${PORT}`);

    console.log(`Health: http://localhost:${PORT}/api/health`);

    console.log(`History: http://localhost:${PORT}/api/assessments`);

    console.log(`Database: ${path.join(__dirname, "evcheck.db")}`);

    console.log("-----------------------------------");

});