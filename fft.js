// Complex number class for FFT
export class Complex {
    constructor(real, imag) {
        this.real = real;
        this.imag = imag;
    }
    
    add(other) {
        return new Complex(
            this.real + other.real,
            this.imag + other.imag
        );
    }
    
    sub(other) {
        return new Complex(
            this.real - other.real,
            this.imag - other.imag
        );
    }
    
    mul(other) {
        return new Complex(
            this.real * other.real - this.imag * other.imag,
            this.real * other.imag + this.imag * other.real
        );
    }
    
    magnitude() {
        return Math.sqrt(this.real * this.real + this.imag * this.imag);
    }
}

// FFT Implementation (Cooley-Tukey algorithm)
export function fft(samples) {
    const n = samples.length;
    
    if (n === 1) {
        return [new Complex(samples[0], 0)];
    }
    
    if (n % 2 !== 0) {
        throw new Error("FFT size must be power of 2");
    }
    
    const even = [];
    const odd = [];
    for (let i = 0; i < n; i++) {
        if (i % 2 === 0) {
            even.push(samples[i]);
        } else {
            odd.push(samples[i]);
        }
    }
    
    const evenFFT = fft(even);
    const oddFFT = fft(odd);
    
    const result = new Array(n);
    for (let k = 0; k < n / 2; k++) {
        const angle = -2 * Math.PI * k / n;
        const twiddle = new Complex(Math.cos(angle), Math.sin(angle));
        const t = twiddle.mul(oddFFT[k]);
        
        result[k] = evenFFT[k].add(t);
        result[k + n / 2] = evenFFT[k].sub(t);
    }
    
    return result;
}

// Apply Hann window
export function applyHannWindow(samples) {
    const n = samples.length;
    const windowed = new Float32Array(n);
    
    for (let i = 0; i < n; i++) {
        const window = 0.5 * (1 - Math.cos(2 * Math.PI * i / (n - 1)));
        windowed[i] = samples[i] * window;
    }
    
    return windowed;
}

// Convert amplitude to dB
export function amplitudeToDb(amplitude) {
    if (amplitude === 0) {
        return -100;
    }
    return 20 * Math.log10(amplitude);
}

// Compute average spectrum with mode selection
export function computeAverageSpectrum(audioBuffer, mode) {
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    
    const fftSize = 8192;
    const numChunks = Math.floor(channelData.length / fftSize);
    
    const avgSpectrum = new Array(fftSize / 2).fill(0);
    
    for (let chunk = 0; chunk < numChunks; chunk++) {
        const start = chunk * fftSize;
        const samples = channelData.slice(start, start + fftSize);
        const windowed = applyHannWindow(samples);
        const fftResult = fft(Array.from(windowed));
        
        for (let i = 0; i < fftSize / 2; i++) {
            avgSpectrum[i] += fftResult[i].magnitude();
        }
    }
    
    for (let i = 0; i < avgSpectrum.length; i++) {
        avgSpectrum[i] /= numChunks;
    }
    
    const frequencyResolution = sampleRate / fftSize;
    
    const frequencyData = [];
    for (let i = 0; i < avgSpectrum.length; i++) {
        const frequency = i * sampleRate / fftSize;
        const amplitude = avgSpectrum[i];
        const scaledAmplitude = amplitude / fftSize;
        
        let finalAmplitude;
        if (mode === 'psd') {
            // Power Spectral Density: normalize by frequency resolution
            finalAmplitude = scaledAmplitude / Math.sqrt(frequencyResolution);
        } else {
            // Power Per Bin: keep as is
            finalAmplitude = scaledAmplitude;
        }
        
        const db = amplitudeToDb(finalAmplitude);
        frequencyData.push({ frequency, db });
    }
    
    return frequencyData;
}
