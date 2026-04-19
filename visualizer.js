// Convert frequency to x position (logarithmic)
function frequencyToX(freq, minFreq, maxFreq, width) {
    const minLog = Math.log10(minFreq);
    const maxLog = Math.log10(maxFreq);
    const freqLog = Math.log10(freq);
    return ((freqLog - minLog) / (maxLog - minLog)) * width;
}

// Convert dB to y position (linear, inverted)
function dbToY(db, minDb, maxDb, height) {
    return height - ((db - minDb) / (maxDb - minDb)) * height;
}

// Draw spectrum
export function drawSpectrum(frequencyData, canvas, mode) {

    
    if (mode === 'octave') {
        drawOctaveBands(frequencyData, canvas, mode);
        return;
    }

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    
    const maxDb = 0;
    const minDb = -80;
    
    const minFreq = 20;
    const maxFreq = 20000;
    
    // Draw grid
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    
    // Frequency grid
    const freqMarks = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
    for (const freq of freqMarks) {
        const x = frequencyToX(freq, minFreq, maxFreq, width);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
        
        ctx.fillStyle = '#666';
        ctx.font = '11px Arial';
        ctx.textAlign = 'center';
        const label = freq >= 1000 ? (freq/1000 + 'k') : freq.toString();
        ctx.fillText(label, x, height - 5);
    }
    
    // dB grid
    ctx.strokeStyle = '#ddd';
    for (let db = 0; db >= minDb; db -= 10) {
        const y = dbToY(db, minDb, maxDb, height);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
        
        ctx.fillStyle = '#666';
        ctx.font = '11px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(db + ' dB', 5, y - 3);
    }
    
    // Draw spectrum line
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    let firstPoint = true;
    for (const point of frequencyData) {
        if (point.frequency < minFreq || point.frequency > maxFreq) {
            continue;
        }
        
        const x = frequencyToX(point.frequency, minFreq, maxFreq, width);
        const y = dbToY(point.db, minDb, maxDb, height);
        
        if (firstPoint) {
            ctx.moveTo(x, y);
            firstPoint = false;
        } else {
            ctx.lineTo(x, y);
        }
    }
    
    ctx.stroke();
    
    // Draw mode label
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'right';
    const modeLabel = mode === 'psd' ? 'Mode: Power Spectral Density' : 'Mode: Power Per Bin';
    ctx.fillText(modeLabel, width - 10, 20);
}

// Calculate octave band data
function calculateOctaveBands(frequencyData) {
    const octaveBands = [
        { name: '31 Hz', fLow: 22, fHigh: 44, center: 31.5 },
        { name: '63 Hz', fLow: 44, fHigh: 88, center: 63 },
        { name: '125 Hz', fLow: 88, fHigh: 177, center: 125 },
        { name: '250 Hz', fLow: 177, fHigh: 355, center: 250 },
        { name: '500 Hz', fLow: 355, fHigh: 710, center: 500 },
        { name: '1 kHz', fLow: 710, fHigh: 1420, center: 1000 },
        { name: '2 kHz', fLow: 1420, fHigh: 2840, center: 2000 },
        { name: '4 kHz', fLow: 2840, fHigh: 5680, center: 4000 },
        { name: '8 kHz', fLow: 5680, fHigh: 11360, center: 8000 },
        { name: '16 kHz', fLow: 11360, fHigh: 22720, center: 16000 }
    ];
    
    const bandData = [];
    
    for (const band of octaveBands) {
        const pointsInBand = frequencyData.filter(point => 
            point.frequency >= band.fLow && point.frequency < band.fHigh
        );
        
        if (pointsInBand.length === 0) {
            bandData.push({ ...band, db: -100 });
            continue;
        }
        
        // Convert dB to power, sum all power in the band, then back to dB
        const powerSum = pointsInBand.reduce((sum, point) => {
            return sum + Math.pow(10, point.db / 10);
        }, 0);
        const bandDb = 10 * Math.log10(powerSum);
        
        bandData.push({ ...band, db: bandDb });
    }
    
    return bandData;
}

// Draw octave band bar graph
function drawOctaveBands(frequencyData, canvas, mode) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    
    const bandData = calculateOctaveBands(frequencyData);
    
    const maxDb = 0;
    const minDb = -80;
    
    const margin = { top: 40, right: 20, bottom: 60, left: 60 };
    const graphWidth = width - margin.left - margin.right;
    const graphHeight = height - margin.top - margin.bottom;
    
    const barWidth = graphWidth / bandData.length;
    const barPadding = barWidth * 0.1;
    
    // Draw dB grid lines
    ctx.strokeStyle = '#ddd';
    ctx.lineWidth = 1;
    for (let db = 0; db >= minDb; db -= 10) {
        const y = margin.top + graphHeight - ((db - minDb) / (maxDb - minDb)) * graphHeight;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(margin.left + graphWidth, y);
        ctx.stroke();
        
        ctx.fillStyle = '#666';
        ctx.font = '11px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(db + ' dB', margin.left - 5, y + 4);
    }
    
    // Draw bars
    bandData.forEach((band, i) => {
        const x = margin.left + i * barWidth + barPadding;
        const barActualWidth = barWidth - 2 * barPadding;
        
        const normalizedDb = Math.max(minDb, Math.min(maxDb, band.db));
        const barHeight = ((normalizedDb - minDb) / (maxDb - minDb)) * graphHeight;
        const y = margin.top + graphHeight - barHeight;
        
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(x, y, barActualWidth, barHeight);
        
        ctx.strokeStyle = '#1e40af';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barActualWidth, barHeight);
        
        ctx.fillStyle = '#333';
        ctx.font = '11px Arial';
        ctx.textAlign = 'center';
        ctx.save();
        ctx.translate(x + barActualWidth / 2, height - margin.bottom + 15);
        ctx.rotate(-Math.PI / 4);
        ctx.fillText(band.name, 0, 0);
        ctx.restore();
        
        if (barHeight > 20) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(band.db.toFixed(1), x + barActualWidth / 2, y + 15);
        }
    });
    
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, margin.top + graphHeight);
    ctx.lineTo(margin.left + graphWidth, margin.top + graphHeight);
    ctx.stroke();
    
    ctx.fillStyle = '#333';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Octave Band Analysis - ' + (mode === 'psd' ? 'Power Spectral Density' : 'Power Per Bin'), width / 2, 20);
    
    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Level (dB)', 0, 0);
    ctx.restore();
}