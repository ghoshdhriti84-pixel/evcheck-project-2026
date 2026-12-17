// EV Battery Estimator - TensorFlow.js Training

const trainButton = document.getElementById("trainButton");
const statusText = document.getElementById("status");

const CSV_PATH = "data/battery-training-data.csv";

// Input features
const inputColumns = [
    "vehicle_age",
    "mileage",
    "original_capacity",
    "current_capacity",
    "temperature",
    "fast_charging",
    "energy_consumption"
];

// Output features
const outputColumns = [
    "battery_soh",
    "actual_range"
];

// Normalization limits
const inputMin = [1, 10000, 40, 34, 20, 5, 14];
const inputMax = [7, 120000, 75, 58, 40, 40, 19];

const outputMin = [77.3, 227];
const outputMax = [97.5, 343];

let model;

function normalize(value, min, max) {
    return (value - min) / (max - min);
}

// Load CSV dataset
async function loadDataset() {

    const response = await fetch(CSV_PATH);

    if (!response.ok) {
        throw new Error("Could not load training dataset.");
    }

    const csvText = await response.text();

    const lines = csvText.trim().split(/\r?\n/);

    const headers = lines[0].split(",");

    const inputData = [];
    const outputData = [];

    for (let i = 1; i < lines.length; i++) {

        const values = lines[i].split(",").map(Number);

        const row = {};

        headers.forEach((header, index) => {
            row[header.trim()] = values[index];
        });

        const inputs = inputColumns.map((column, index) =>
            normalize(
                row[column],
                inputMin[index],
                inputMax[index]
            )
        );

        const outputs = outputColumns.map((column, index) =>
            normalize(
                row[column],
                outputMin[index],
                outputMax[index]
            )
        );

        inputData.push(inputs);
        outputData.push(outputs);
    }

    return {
        inputs: tf.tensor2d(inputData),
        outputs: tf.tensor2d(outputData)
    };
}

// Create neural network
function createModel() {

    const neuralNetwork = tf.sequential();

    neuralNetwork.add(tf.layers.dense({
        inputShape: [7],
        units: 32,
        activation: "relu"
    }));

    neuralNetwork.add(tf.layers.dense({
        units: 16,
        activation: "relu"
    }));

    neuralNetwork.add(tf.layers.dense({
        units: 2,
        activation: "linear"
    }));

    neuralNetwork.compile({
        optimizer: tf.train.adam(0.01),
        loss: "meanSquaredError",
        metrics: ["mae"]
    });

    return neuralNetwork;
}

// Train model
async function trainModel() {

    trainButton.disabled = true;

    try {

        statusText.textContent = "Loading dataset...";

        const dataset = await loadDataset();

        statusText.textContent = "Creating neural network...";

        model = createModel();

        statusText.textContent = "Training started...";

        await model.fit(
            dataset.inputs,
            dataset.outputs,
            {
                epochs: 200,
                batchSize: 2,
                shuffle: true,

                callbacks: {

                    onEpochEnd: async (epoch, logs) => {

                        statusText.textContent =
                            `Training: ${epoch + 1}/200 | Loss: ${logs.loss.toFixed(5)}`;

                        await tf.nextFrame();
                    }

                }
            }
        );

        statusText.textContent = "Training completed! Saving model...";

        await model.save("downloads://ev-battery-model");

        // Download normalization configuration
        const config = {
            inputColumns,
            outputColumns,
            inputMin,
            inputMax,
            outputMin,
            outputMax
        };

        const blob = new Blob(
            [JSON.stringify(config, null, 2)],
            { type: "application/json" }
        );

        const link = document.createElement("a");

        link.href = URL.createObjectURL(blob);
        link.download = "model-config.json";

        link.click();

        URL.revokeObjectURL(link.href);

        dataset.inputs.dispose();
        dataset.outputs.dispose();

        statusText.textContent =
            "SUCCESS! Model trained and downloaded successfully.";

    } catch (error) {

        console.error(error);

        statusText.textContent =
            "ERROR: " + error.message;

    } finally {

        trainButton.disabled = false;

    }
}

// Button event
trainButton.addEventListener("click", trainModel);