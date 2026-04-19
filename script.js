import * as Audio from './fft.js';
import * as visualizer from './visualizer.js';

// Audio context
const audioContext = new AudioContext();
let currentAudioBuffer = null;

// Show status message
function showStatus(message) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.style.display = 'block';
}

// File input handler
document.getElementById('fileInput').addEventListener('change', async function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    showStatus('Loading audio file...');
    
    try {
        const arrayBuffer = await file.arrayBuffer();
        showStatus('Decoding audio...');
        
        currentAudioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        showStatus('Computing spectrum...');
        
        const mode = document.querySelector('input[name="mode"]:checked').value;
        const frequencyData = Audio.computeAverageSpectrum(currentAudioBuffer, mode);
        
        showStatus('Drawing spectrum...');
        
        const canvas = document.getElementById('canvas');
        canvas.width = 1000;
        canvas.height = 500;
        visualizer.drawSpectrum(frequencyData, canvas, mode);
        //
        showStatus('Analysis complete! Duration: ' + currentAudioBuffer.duration.toFixed(2) + 's, Sample Rate: ' + currentAudioBuffer.sampleRate + ' Hz');
    } catch (error) {
        showStatus('Error: ' + error.message);
        console.error(error);
    }
});

// Visualization type change handler
document.querySelectorAll('input[name="vizType"]').forEach(radio => {
    radio.addEventListener('change', function() {
        if (currentAudioBuffer) {
            showStatus('Redrawing visualization...');
            
            const mode = document.querySelector('input[name="mode"]:checked').value;
            const frequencyData = Audio.computeAverageSpectrum(currentAudioBuffer, mode);
            
            const canvas = document.getElementById('canvas');
            Visual.drawSpectrum(frequencyData, canvas, mode);
            
            const vizType = this.value;
            showStatus('Visualization updated to ' + (vizType === 'octave' ? 'Octave Bands' : 'Frequency Spectrum'));
        }
    });
});