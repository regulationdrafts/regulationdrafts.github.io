// Ticks and chimes are synthesized; the groan tubes use local recordings.
class WheelSounds {
    constructor(button) {
        this.recordings = {};
        this.spinSound = document.querySelector('#spin-sound');
        this.winnerSound = document.querySelector('#winner-sound');
        this.enabled = Boolean(window.AudioContext);
        button.hidden = !this.enabled;
        const previews = document.querySelectorAll('[data-preview]');
        const updatePreviews = () => {
            for (const preview of previews) {
                const sound = document.getElementById(preview.dataset.preview);
                preview.disabled = !this.enabled || sound.value === 'off';
            }
        };
        for (const preview of previews) {
            const sound = document.getElementById(preview.dataset.preview);
            preview.onclick = () => this.preview(sound);
            sound.onchange = updatePreviews;
        }
        updatePreviews();
        button.onclick = () => {
            this.enabled = !this.enabled;
            button.setAttribute('aria-pressed', this.enabled);
            button.title = this.enabled ? 'mute wheel sounds' : 'unmute wheel sounds';
            if (this.enabled && this.onUnmute) {
                this.onUnmute();
                this.onUnmute = null;
            }
            if (this.output) this.output.gain.setTargetAtTime(this.enabled ? 1 : 0, this.audio.currentTime, 0.018);
            updatePreviews();
        };
    }

    start() {
        if (!this.enabled) return false;
        try {
            this.audio ??= new AudioContext();
            if (this.audio.state !== 'running') this.audio.resume().catch(() => {});
            // Fade any unfinished preview before the next effect starts.
            if (this.output) this.output.gain.setTargetAtTime(0, this.audio.currentTime, 0.03);
            this.output = this.audio.createGain();
            this.output.connect(this.audio.destination);
            return true;
        } catch {
            // Browsers that block audio can still spin the wheel.
            this.enabled = false;
            return false;
        }
    }

    preview(sound) {
        if (!this.start()) return;
        const now = this.audio.currentTime;
        if (sound === this.winnerSound) {
            this.winner();
        } else if (sound.value === 'groan') {
            this.groan('spin');
        } else {
            for (let i = 0; i < 12; i++) this.click(now + 0.04 * i + 0.005 * i ** 2);
        }
    }

    startSpin(motion, startTurn, pegs, offset = 0) {
        if (!this.enabled) {
            // If sound is switched on mid-spin, join the wheel at its current speed.
            const started = performance.now();
            this.onUnmute = () => this.startSpin(motion, startTurn, pegs, (performance.now() - started) / 1000);
            return;
        }
        if (!this.start()) return;
        if (this.winnerSound.value === 'groan') this.loadGroan('winner');
        if (motion.seconds <= 0.001) return;
        if (this.spinSound.value === 'groan') {
            this.groan('spin', motion, offset);
        } else if (this.spinSound.value === 'ticks') {
            // Schedule peg crossings on the audio clock so dropped frames don't skip ticks.
            const started = this.audio.currentTime - offset;
            let last = -Infinity;
            const first = Math.floor(startTurn * pegs) + 1;
            for (let peg = first; peg < (startTurn + motion.turns) * pegs; peg++) {
                const progress = motion.progressAt(peg / pegs - startTurn);
                const time = started + progress * motion.seconds;
                if (time < this.audio.currentTime) continue;
                // Thin out the fastest clicks to keep them from merging into a buzz.
                if (time - last < 0.03 + 0.1 * progress ** 2) continue;
                this.click(time);
                last = time;
            }
        }
    }

    loadGroan(clip) {
        return this.recordings[clip] ??= fetch(`groan-tube-${clip}.mp3`)
            .then(response => {
                if (!response.ok) throw new Error(response.statusText);
                return response.arrayBuffer();
            })
            .then(data => this.audio.decodeAudioData(data))
            .catch(() => {
                // Allow another attempt on the next preview or spin.
                delete this.recordings[clip];
            });
    }

    async groan(clip, motion, offset = 0) {
        const output = this.output;
        const started = this.audio.currentTime - offset;
        const buffer = await this.loadGroan(clip);
        if (!buffer || output !== this.output) return;

        const source = this.audio.createBufferSource();
        source.buffer = buffer;
        const now = this.audio.currentTime;
        const envelope = this.audio.createGain();
        source.connect(envelope).connect(output);
        envelope.gain.setValueAtTime(0, now);
        envelope.gain.linearRampToValueAtTime(1, now + 0.025);
        if (!motion) {
            // End the spin preview in the pause after the first two flips.
            source.start(now, 0, clip === 'spin' ? 1.1 : buffer.duration);
            return;
        }

        // Advance 120 ms of the recording per revolution, plus a steady baseline
        // so the final groan trails off naturally rather than slowing to zero pitch.
        const elapsed = now - started;
        if (elapsed >= motion.seconds) return;
        const progress = elapsed / motion.seconds;
        const perTurn = 0.12;
        const baseline = (buffer.duration - perTurn * motion.turns) / motion.seconds;
        const rates = new Float32Array(64);
        for (let i = 0; i < rates.length; i++) {
            const p = progress + (1 - progress) * i / (rates.length - 1);
            rates[i] = baseline + perTurn * motion.speedAt(p);
        }
        source.playbackRate.setValueCurveAtTime(rates, now, motion.seconds - elapsed);
        source.start(now, baseline * elapsed + perTurn * motion.turnsAt(progress));
    }

    tone(time, frequency, volume, duration, endFrequency = frequency) {
        const oscillator = this.audio.createOscillator();
        const envelope = this.audio.createGain();
        oscillator.frequency.setValueAtTime(frequency, time);
        oscillator.frequency.exponentialRampToValueAtTime(endFrequency, time + duration);
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(volume, time + 0.002);
        envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        oscillator.connect(envelope).connect(this.output);
        oscillator.start(time);
        oscillator.stop(time + duration);
    }

    click(time) {
        this.tone(time, 820, 0.15, 0.045, 420);
        this.tone(time, 2450, 0.07, 0.018, 1450);
    }

    winner() {
        this.onUnmute = null;
        if (!this.enabled || !this.audio || this.winnerSound.value === 'off') return;
        const now = this.audio.currentTime;
        if (this.winnerSound.value === 'groan') {
            this.groan('winner');
            return;
        }
        // A rising major chord, with a quiet bell overtone on each note.
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
            const time = now + i * 0.085;
            this.tone(time, frequency, 0.13, i === 3 ? 0.65 : 0.4);
            this.tone(time, frequency * 2.01, 0.03, 0.19);
        });
    }
}
