// Global variables
let rawData = [];
let processedData = [];
let trainData = [];
let testData = [];
let model = null;
let featureNames = [];
let scaler = null;

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    document.getElementById('uploadBtn').addEventListener('click', () => {
        document.getElementById('fileInput').click();
    });
    
    document.getElementById('fileInput').addEventListener('change', handleFileUpload);
    document.getElementById('useSampleBtn').addEventListener('click', loadSampleDataset);
    document.getElementById('preprocessBtn').addEventListener('click', preprocessData);
    document.getElementById('trainBtn').addEventListener('click', trainModel);
    document.getElementById('evaluateBtn').addEventListener('click', evaluateModel);
    document.getElementById('predictBtn').addEventListener('click', makePrediction);
}

// Generate sample dataset
function generateSampleDataset() {
    const brands = [
        { name: 'Toyota', goodwill: 8.5 },
        { name: 'Honda', goodwill: 8.0 },
        { name: 'BMW', goodwill: 9.0 },
        { name: 'Mercedes', goodwill: 9.5 },
        { name: 'Hyundai', goodwill: 7.0 },
        { name: 'Ford', goodwill: 7.5 },
        { name: 'Volkswagen', goodwill: 8.0 },
        { name: 'Nissan', goodwill: 7.5 },
        { name: 'Audi', goodwill: 9.0 },
        { name: 'Kia', goodwill: 7.0 }
    ];
    
    const dataset = [];
    
    for (let i = 0; i < 300; i++) {
        const brand = brands[Math.floor(Math.random() * brands.length)];
        const age = Math.floor(Math.random() * 15);
        const horsepower = 80 + Math.random() * 320;
        const mileage = 8 + Math.random() * 20;
        const engineSize = 1000 + Math.random() * 3500;
        const kmDriven = age * 10000 + Math.random() * 50000;
        const fuelType = Math.floor(Math.random() * 4) + 1;
        const transmission = Math.floor(Math.random() * 2) + 1;
        const seating = [2, 4, 5, 7, 8][Math.floor(Math.random() * 5)];
        const owners = Math.min(Math.floor(Math.random() * 4) + 1, 5);
        const bootSpace = 250 + Math.random() * 500;
        
        // Calculate base price with realistic correlations
        let basePrice = 500000;
        basePrice += brand.goodwill * 100000;
        basePrice += horsepower * 300;
        basePrice += mileage * 5000;
        basePrice += (engineSize / 1000) * 50000;
        basePrice -= age * 50000;
        basePrice -= (kmDriven / 10000) * 8000;
        basePrice += (fuelType === 3 ? 200000 : 0); // Electric premium
        basePrice += (transmission === 2 ? 100000 : 0); // Automatic premium
        basePrice += seating * 20000;
        basePrice -= owners * 30000;
        basePrice += bootSpace * 100;
        
        // Add random variation
        basePrice += (Math.random() - 0.5) * 200000;
        basePrice = Math.max(basePrice, 150000);
        
        dataset.push({
            Brand_Goodwill: parseFloat(brand.goodwill.toFixed(1)),
            Horsepower: parseFloat(horsepower.toFixed(1)),
            Mileage_kmpl: parseFloat(mileage.toFixed(1)),
            Engine_Size_cc: parseFloat(engineSize.toFixed(0)),
            Car_Age_years: age,
            KM_Driven: parseFloat(kmDriven.toFixed(0)),
            Fuel_Type: fuelType,
            Transmission: transmission,
            Seating_Capacity: seating,
            Num_Owners: owners,
            Boot_Space_liters: parseFloat(bootSpace.toFixed(0)),
            Price: parseFloat(basePrice.toFixed(0))
        });
    }
    
    return dataset;
}

// Load sample dataset
function loadSampleDataset() {
    rawData = generateSampleDataset();
    featureNames = Object.keys(rawData[0]).filter(key => key !== 'Price');
    
    updateDataStatus('Sample dataset loaded', true);
    displayDataPreview();
    document.getElementById('dataPreviewSection').style.display = 'block';
    document.getElementById('preprocessingSection').style.display = 'block';
}

// Handle CSV file upload
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const text = e.target.result;
        rawData = parseCSV(text);
        
        if (rawData.length > 0) {
            featureNames = Object.keys(rawData[0]).filter(key => key !== 'Price');
            updateDataStatus('CSV file loaded successfully', true);
            displayDataPreview();
            document.getElementById('dataPreviewSection').style.display = 'block';
            document.getElementById('preprocessingSection').style.display = 'block';
        } else {
            updateDataStatus('Error: Invalid CSV format', false);
        }
    };
    reader.readAsText(file);
}

// Parse CSV file
function parseCSV(text) {
    const lines = text.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        if (values.length === headers.length) {
            const row = {};
            headers.forEach((header, index) => {
                const value = values[index].trim();
                row[header] = isNaN(value) ? value : parseFloat(value);
            });
            data.push(row);
        }
    }
    
    return data;
}

// Update data status
function updateDataStatus(message, success) {
    const statusElement = document.getElementById('dataStatus');
    statusElement.textContent = message;
    statusElement.className = 'status-badge';
    statusElement.style.background = success ? '#28a745' : '#dc3545';
    
    document.getElementById('totalRecords').textContent = rawData.length;
}

// Display data preview
function displayDataPreview() {
    const previewDiv = document.getElementById('dataPreview');
    const statsDiv = document.getElementById('dataStats');
    
    // Create table
    let tableHTML = '<table><thead><tr>';
    const headers = Object.keys(rawData[0]);
    headers.forEach(header => {
        tableHTML += `<th>${header}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';
    
    // Show first 10 rows
    const previewRows = rawData.slice(0, 10);
    previewRows.forEach(row => {
        tableHTML += '<tr>';
        headers.forEach(header => {
            tableHTML += `<td>${row[header]}</td>`;
        });
        tableHTML += '</tr>';
    });
    tableHTML += '</tbody></table>';
    previewDiv.innerHTML = tableHTML;
    
    // Display statistics
    const stats = calculateBasicStats();
    let statsHTML = '';
    
    Object.keys(stats).forEach(key => {
        statsHTML += `
            <div class="stat-card">
                <div class="stat-label">${key}</div>
                <div class="stat-value">${stats[key]}</div>
            </div>
        `;
    });
    
    statsDiv.innerHTML = statsHTML;
}

// Calculate basic statistics
function calculateBasicStats() {
    const prices = rawData.map(row => row.Price);
    return {
        'Min Price': `₹${Math.min(...prices).toLocaleString()}`,
        'Max Price': `₹${Math.max(...prices).toLocaleString()}`,
        'Avg Price': `₹${Math.round(prices.reduce((a, b) => a + b, 0) / prices.length).toLocaleString()}`,
        'Records': rawData.length
    };
}

// Preprocess data
function preprocessData() {
    const handleMissing = document.getElementById('handleMissing').checked;
    const removeOutliers = document.getElementById('removeOutliers').checked;
    const normalizeFeatures = document.getElementById('normalizeFeatures').checked;
    const testSplit = parseFloat(document.getElementById('testSplit').value);
    
    let data = [...rawData];
    let messages = [];
    
    // Handle missing values
    if (handleMissing) {
        data = handleMissingValues(data);
        messages.push('✓ Missing values handled');
    }
    
    // Remove outliers
    if (removeOutliers) {
        const beforeCount = data.length;
        data = removeOutliersIQR(data);
        messages.push(`✓ Outliers removed (${beforeCount - data.length} records)`);
    }
    
    // Split data
    const splitIndex = Math.floor(data.length * (1 - testSplit));
    const shuffled = shuffleArray(data);
    trainData = shuffled.slice(0, splitIndex);
    testData = shuffled.slice(splitIndex);
    
    messages.push(`✓ Data split: ${trainData.length} train, ${testData.length} test`);
    
    // Normalize features
    if (normalizeFeatures) {
        const scalerResult = fitScaler(trainData);
        scaler = scalerResult.scaler;
        trainData = scalerResult.scaled;
        testData = transformData(testData, scaler);
        messages.push('✓ Features normalized');
    }
    
    processedData = data;
    
    // Update UI
    document.getElementById('trainSize').textContent = `${trainData.length} samples`;
    document.getElementById('testSize').textContent = `${testData.length} samples`;
    
    const resultsHTML = `
        <div class="alert alert-success">
            <h3>✅ Preprocessing Complete</h3>
            ${messages.map(msg => `<p>${msg}</p>`).join('')}
        </div>
    `;
    document.getElementById('preprocessingResults').innerHTML = resultsHTML;
    
    document.getElementById('trainingSection').style.display = 'block';
}

// Handle missing values
function handleMissingValues(data) {
    const headers = Object.keys(data[0]);
    const medians = {};
    
    headers.forEach(header => {
        const values = data.map(row => row[header]).filter(v => v !== null && v !== undefined && !isNaN(v));
        medians[header] = median(values);
    });
    
    return data.map(row => {
        const newRow = { ...row };
        headers.forEach(header => {
            if (newRow[header] === null || newRow[header] === undefined || isNaN(newRow[header])) {
                newRow[header] = medians[header];
            }
        });
        return newRow;
    });
}

// Remove outliers using IQR method
function removeOutliersIQR(data) {
    const priceValues = data.map(row => row.Price);
    const q1 = quantile(priceValues, 0.25);
    const q3 = quantile(priceValues, 0.75);
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    
    return data.filter(row => row.Price >= lowerBound && row.Price <= upperBound);
}

// Fit scaler (Min-Max normalization)
function fitScaler(data) {
    const mins = {};
    const maxs = {};
    
    featureNames.forEach(feature => {
        const values = data.map(row => row[feature]);
        mins[feature] = Math.min(...values);
        maxs[feature] = Math.max(...values);
    });
    
    const scaled = data.map(row => {
        const newRow = { ...row };
        featureNames.forEach(feature => {
            const range = maxs[feature] - mins[feature];
            newRow[feature] = range === 0 ? 0 : (row[feature] - mins[feature]) / range;
        });
        return newRow;
    });
    
    return { scaler: { mins, maxs }, scaled };
}

// Transform data using fitted scaler
function transformData(data, scaler) {
    return data.map(row => {
        const newRow = { ...row };
        featureNames.forEach(feature => {
            const range = scaler.maxs[feature] - scaler.mins[feature];
            newRow[feature] = range === 0 ? 0 : (row[feature] - scaler.mins[feature]) / range;
        });
        return newRow;
    });
}

// Train linear regression model
function trainModel() {
    document.getElementById('trainBtn').disabled = true;
    const progressDiv = document.getElementById('trainingProgress');
    progressDiv.innerHTML = '<div class="alert alert-info"><p class="loading">🔄 Training model...</p></div>';
    
    setTimeout(() => {
        // Prepare training data
        const X_train = trainData.map(row => featureNames.map(f => row[f]));
        const y_train = trainData.map(row => row.Price);
        
        // Train linear regression
        model = trainLinearRegression(X_train, y_train);
        
        progressDiv.innerHTML = `
            <div class="alert alert-success">
                <h3>✅ Model Training Complete</h3>
                <p>✓ Linear Regression model trained successfully</p>
                <p>✓ Coefficients calculated for ${featureNames.length} features</p>
            </div>
        `;
        
        document.getElementById('modelStatus').textContent = 'Trained ✓';
        document.getElementById('evaluateBtn').disabled = false;
        document.getElementById('trainBtn').disabled = false;
    }, 1000);
}

// Linear Regression using Normal Equation
function trainLinearRegression(X, y) {
    const n = X.length;
    const m = X[0].length;
    
    // Add bias term (column of 1s)
    const X_with_bias = X.map(row => [1, ...row]);
    
    // Convert to matrices
    const X_matrix = X_with_bias;
    const y_vector = y;
    
    // Calculate using Normal Equation: θ = (X^T X)^(-1) X^T y
    const X_transpose = transpose(X_matrix);
    const XtX = matrixMultiply(X_transpose, X_matrix);
    const XtX_inv = matrixInverse(XtX);
    const Xty = matrixVectorMultiply(X_transpose, y_vector);
    const theta = matrixVectorMultiply(XtX_inv, Xty);
    
    return {
        coefficients: theta.slice(1),
        intercept: theta[0],
        featureNames: featureNames
    };
}

// Predict using trained model
function predict(X) {
    return X.map(row => {
        let prediction = model.intercept;
        for (let i = 0; i < row.length; i++) {
            prediction += model.coefficients[i] * row[i];
        }
        return prediction;
    });
}

// Evaluate model
function evaluateModel() {
    const X_test = testData.map(row => featureNames.map(f => row[f]));
    const y_test = testData.map(row => row.Price);
    const y_pred = predict(X_test);
    
    // Calculate metrics
    const r2 = calculateR2(y_test, y_pred);
    const rmse = calculateRMSE(y_test, y_pred);
    const mae = calculateMAE(y_test, y_pred);
    
    // Update UI
    document.getElementById('r2Score').textContent = r2.toFixed(4);
    document.getElementById('rmseScore').textContent = `₹${Math.round(rmse).toLocaleString()}`;
    document.getElementById('maeScore').textContent = `₹${Math.round(mae).toLocaleString()}`;
    
    document.getElementById('r2Display').textContent = r2.toFixed(4);
    document.getElementById('rmseDisplay').textContent = `₹${Math.round(rmse).toLocaleString()}`;
    document.getElementById('maeDisplay').textContent = `₹${Math.round(mae).toLocaleString()}`;
    
    // Display results section
    document.getElementById('resultsSection').style.display = 'block';
    document.getElementById('predictionSection').style.display = 'block';
    
    // Draw charts
    drawScatterChart(y_test, y_pred);
    drawResidualsChart(y_test, y_pred);
    drawFeatureImportanceChart();
}

// Calculate R² score
function calculateR2(y_true, y_pred) {
    const mean_y = y_true.reduce((a, b) => a + b, 0) / y_true.length;
    const ss_tot = y_true.reduce((sum, y) => sum + Math.pow(y - mean_y, 2), 0);
    const ss_res = y_true.reduce((sum, y, i) => sum + Math.pow(y - y_pred[i], 2), 0);
    return 1 - (ss_res / ss_tot);
}

// Calculate RMSE
function calculateRMSE(y_true, y_pred) {
    const mse = y_true.reduce((sum, y, i) => sum + Math.pow(y - y_pred[i], 2), 0) / y_true.length;
    return Math.sqrt(mse);
}

// Calculate MAE
function calculateMAE(y_true, y_pred) {
    return y_true.reduce((sum, y, i) => sum + Math.abs(y - y_pred[i]), 0) / y_true.length;
}

// Draw scatter chart (Actual vs Predicted)
function drawScatterChart(y_true, y_pred) {
    const canvas = document.getElementById('scatterChart');
    const ctx = canvas.getContext('2d');
    
    canvas.width = canvas.offsetWidth;
    canvas.height = 400;
    
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const minVal = Math.min(...y_true, ...y_pred);
    const maxVal = Math.max(...y_true, ...y_pred);
    const range = maxVal - minVal;
    
    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, canvas.height - padding);
    ctx.stroke();
    
    // Draw diagonal line (perfect prediction)
    ctx.strokeStyle = '#dc3545';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding, canvas.height - padding);
    ctx.lineTo(canvas.width - padding, padding);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Plot points
    ctx.fillStyle = 'rgba(30, 60, 114, 0.6)';
    for (let i = 0; i < y_true.length; i++) {
        const x = padding + ((y_true[i] - minVal) / range) * chartWidth;
        const y = canvas.height - padding - ((y_pred[i] - minVal) / range) * chartHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Labels
    ctx.fillStyle = '#333';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Actual Price', canvas.width / 2, canvas.height - 20);
    
    ctx.save();
    ctx.translate(20, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Predicted Price', 0, 0);
    ctx.restore();
}

// Draw residuals chart
function drawResidualsChart(y_true, y_pred) {
    const canvas = document.getElementById('residualsChart');
    const ctx = canvas.getContext('2d');
    
    canvas.width = canvas.offsetWidth;
    canvas.height = 400;
    
    const residuals = y_true.map((y, i) => y - y_pred[i]);
    
    const padding = 60;
    const chartWidth = canvas.width - 2 * padding;
    const chartHeight = canvas.height - 2 * padding;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const maxResidual = Math.max(...residuals.map(Math.abs));
    
    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, canvas.height / 2);
    ctx.lineTo(canvas.width - padding, canvas.height / 2);
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, canvas.height - padding);
    ctx.stroke();
    
    // Plot residuals
    const barWidth = chartWidth / residuals.length;
    residuals.forEach((residual, i) => {
        const x = padding + i * barWidth;
        const barHeight = (Math.abs(residual) / maxResidual) * (chartHeight / 2);
        const y = residual > 0 ? canvas.height / 2 - barHeight : canvas.height / 2;
        
        ctx.fillStyle = residual > 0 ? 'rgba(40, 167, 69, 0.6)' : 'rgba(220, 53, 69, 0.6)';
        ctx.fillRect(x, y, barWidth - 1, barHeight);
    });
    
    // Labels
    ctx.fillStyle = '#333';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Test Samples', canvas.width / 2, canvas.height - 20);
    
    ctx.save();
    ctx.translate(20, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Residuals', 0, 0);
    ctx.restore();
}

// Draw feature importance chart
function drawFeatureImportanceChart() {
    const canvas = document.getElementById('featureImportanceChart');
    const ctx = canvas.getContext('2d');
    
    canvas.width = canvas.offsetWidth;
    canvas.height = 400;
    
    const padding = 150;
    const chartWidth = canvas.width - padding - 60;
    const chartHeight = canvas.height - 100;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const coefficients = model.coefficients.map(Math.abs);
    const maxCoef = Math.max(...coefficients);
    
    const barHeight = chartHeight / featureNames.length;
    
    featureNames.forEach((name, i) => {
        const barWidth = (coefficients[i] / maxCoef) * chartWidth;
        const y = 50 + i * barHeight;
        
        // Draw bar
        ctx.fillStyle = 'rgba(102, 126, 234, 0.7)';
        ctx.fillRect(padding, y, barWidth, barHeight - 5);
        
        // Draw feature name
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(name, padding - 10, y + barHeight / 2 + 4);
        
        // Draw value
        ctx.textAlign = 'left';
        ctx.fillText(model.coefficients[i].toFixed(2), padding + barWidth + 5, y + barHeight / 2 + 4);
    });
    
    // Title
    ctx.fillStyle = '#333';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Coefficient Values', canvas.width / 2, 30);
}

// Make prediction for new car
function makePrediction() {
    const inputs = {
        Brand_Goodwill: parseFloat(document.getElementById('brandGoodwill').value),
        Horsepower: parseFloat(document.getElementById('horsepower').value),
        Mileage_kmpl: parseFloat(document.getElementById('mileage').value),
        Engine_Size_cc: parseFloat(document.getElementById('engineSize').value),
        Car_Age_years: parseFloat(document.getElementById('carAge').value),
        KM_Driven: parseFloat(document.getElementById('kmDriven').value),
        Fuel_Type: parseFloat(document.getElementById('fuelType').value),
        Transmission: parseFloat(document.getElementById('transmission').value),
        Seating_Capacity: parseFloat(document.getElementById('seatingCapacity').value),
        Num_Owners: parseFloat(document.getElementById('numOwners').value),
        Boot_Space_liters: parseFloat(document.getElementById('bootSpace').value)
    };
    
    // Normalize inputs if scaler exists
    let normalizedInputs = { ...inputs };
    if (scaler) {
        featureNames.forEach(feature => {
            const range = scaler.maxs[feature] - scaler.mins[feature];
            normalizedInputs[feature] = range === 0 ? 0 : (inputs[feature] - scaler.mins[feature]) / range;
        });
    }
    
    // Make prediction
    const X = [featureNames.map(f => normalizedInputs[f])];
    const prediction = predict(X)[0];
    
    // Display result
    const resultDiv = document.getElementById('predictionResult');
    resultDiv.innerHTML = `
        <h3>🎯 Predicted Car Price</h3>
        <div class="predicted-price">₹${Math.round(prediction).toLocaleString()}</div>
        <p>Based on the provided features and our trained model</p>
    `;
    resultDiv.classList.add('show');
}

// Matrix operations
function transpose(matrix) {
    return matrix[0].map((_, i) => matrix.map(row => row[i]));
}

function matrixMultiply(a, b) {
    const result = [];
    for (let i = 0; i < a.length; i++) {
        result[i] = [];
        for (let j = 0; j < b[0].length; j++) {
            let sum = 0;
            for (let k = 0; k < a[0].length; k++) {
                sum += a[i][k] * b[k][j];
            }
            result[i][j] = sum;
        }
    }
    return result;
}

function matrixVectorMultiply(matrix, vector) {
    return matrix.map(row =>
        row.reduce((sum, val, i) => sum + val * vector[i], 0)
    );
}

function matrixInverse(matrix) {
    const n = matrix.length;
    const identity = Array(n).fill(0).map((_, i) => 
        Array(n).fill(0).map((_, j) => i === j ? 1 : 0)
    );
    
    const augmented = matrix.map((row, i) => [...row, ...identity[i]]);
    
    // Gaussian elimination
    for (let i = 0; i < n; i++) {
        let maxRow = i;
        for (let k = i + 1; k < n; k++) {
            if (Math.abs(augmented[k][i]) > Math.abs(augmented[maxRow][i])) {
                maxRow = k;
            }
        }
        [augmented[i], augmented[maxRow]] = [augmented[maxRow], augmented[i]];
        
        const pivot = augmented[i][i];
        if (Math.abs(pivot) < 1e-10) continue;
        
        for (let j = 0; j < 2 * n; j++) {
            augmented[i][j] /= pivot;
        }
        
        for (let k = 0; k < n; k++) {
            if (k !== i) {
                const factor = augmented[k][i];
                for (let j = 0; j < 2 * n; j++) {
                    augmented[k][j] -= factor * augmented[i][j];
                }
            }
        }
    }
    
    return augmented.map(row => row.slice(n));
}

// Utility functions
function median(arr) {
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function quantile(arr, q) {
    const sorted = [...arr].sort((a, b) => a - b);
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    return sorted[base + 1] !== undefined ? 
        sorted[base] + rest * (sorted[base + 1] - sorted[base]) : 
        sorted[base];
}

function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}