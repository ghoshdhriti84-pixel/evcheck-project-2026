// ==========================================
// EVCheck - TensorFlow.js Battery ML Model
// ==========================================

let batteryModel = null;
let modelConfig = null;


// ==========================================
// LOAD TRAINED ML MODEL
// ==========================================

async function loadBatteryModel() {

    try {

        batteryModel = await tf.loadLayersModel(
            "models/ev-battery-model.json"
        );

        const response = await fetch(
            "models/model-config.json"
        );

        if (!response.ok) {
            throw new Error(
                "Could not load model configuration."
            );
        }

        modelConfig = await response.json();

        console.log(
            "EV Battery ML Model loaded successfully!"
        );

        return true;

    } catch (error) {

        console.error(
            "Model loading error:",
            error
        );

        throw error;
    }
}


// ==========================================
// NORMALIZATION FUNCTION
// ==========================================

function normalize(value, min, max) {

    if (max === min) {
        throw new Error("Invalid normalization range.");
    }

    return (value - min) / (max - min);
}


// ==========================================
// BATTERY HEALTH ESTIMATION
// ==========================================

async function estimateBattery(data) {

    if (!batteryModel || !modelConfig) {

        throw new Error(
            "ML model is not loaded."
        );
    }

    // Temperature based on climate

    const temperature =
        data.climate === "hot" ? 35 :
        data.climate === "cold" ? 20 : 25;


    // Fast charging frequency

    const fastCharging =
        data.charging === "frequent" ? 30 : 5;


    // Prepare input features

    const inputValues = [

        Number(data.age),
        Number(data.mileage),
        Number(data.batteryCapacity),
        Number(data.currentCapacity),
        temperature,
        fastCharging,
        Number(data.consumption)

    ];


    // Validate input values

    if (
        inputValues.some(
            value => !Number.isFinite(value)
        )
    ) {

        throw new Error(
            "Please enter valid numerical values."
        );
    }


    // Normalize input values

    const normalizedInputs = inputValues.map(
        (value, index) => {

            return normalize(
                value,
                modelConfig.inputMin[index],
                modelConfig.inputMax[index]
            );

        }
    );


    // Create TensorFlow input tensor

    const inputTensor = tf.tensor2d([
        normalizedInputs
    ]);

    let prediction;


    try {

        // Generate ML prediction

        prediction = batteryModel.predict(
            inputTensor
        );

        const output = await prediction.data();


        // Convert normalized output to original scale

        const health =
            output[0] *
            (
                modelConfig.outputMax[0] -
                modelConfig.outputMin[0]
            ) +
            modelConfig.outputMin[0];


        const estimatedRange =
            output[1] *
            (
                modelConfig.outputMax[1] -
                modelConfig.outputMin[1]
            ) +
            modelConfig.outputMin[1];


        // Final estimated values

        const finalHealth = Math.max(
            0,
            Math.min(100, health)
        );

        const finalRange = Math.max(
            0,
            Math.round(estimatedRange)
        );

        const degradation = 100 - finalHealth;


        // Battery health status

        let healthStatus;

        if (finalHealth >= 90) {

            healthStatus =
                "Excellent estimated capacity";

        } else if (finalHealth >= 80) {

            healthStatus =
                "Good estimated capacity";

        } else if (finalHealth >= 70) {

            healthStatus =
                "Moderate estimated capacity";

        } else {

            healthStatus =
                "Reduced estimated capacity";

        }


        // Battery insights

        const insights = [];

        insights.push(
            `ML-estimated battery health: ${finalHealth.toFixed(1)}%.`
        );

        insights.push(
            `ML-estimated capacity loss: ${degradation.toFixed(1)}%.`
        );

        insights.push(
            `ML-predicted driving range: ${finalRange} km.`
        );

        insights.push(
            "Predictions are experimental and based on a small synthetic training dataset."
        );


        // Additional recommendations

        if (data.charging === "frequent") {

            insights.push(
                "Frequent fast charging should be considered when reviewing battery history."
            );

        }

        if (Number(data.age) >= 5) {

            insights.push(
                "Request a professional battery diagnostic report."
            );

        }

        if (Number(data.mileage) >= 100000) {

            insights.push(
                "Consider a professional battery health assessment."
            );

        }

        if (
            finalRange <
            Number(data.claimedRange) * 0.7
        ) {

            insights.push(
                "The predicted range is substantially below the advertised range."
            );

        }


        // Return results

        return {

            health: Number(
                finalHealth.toFixed(1)
            ),

            degradation: Number(
                degradation.toFixed(1)
            ),

            estimatedRange: finalRange,

            advertisedRange: Number(
                data.claimedRange
            ),

            healthStatus: healthStatus,

            insights: insights

        };

    } finally {

        // Dispose tensors to release memory

        inputTensor.dispose();

        if (prediction) {
            prediction.dispose();
        }

    }

}