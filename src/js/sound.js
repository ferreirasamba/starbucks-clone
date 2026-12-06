const soundBtn = document.getElementById('sound-toggle');
const soundIcon = soundBtn.querySelector('i');

if (typeof Tone === 'undefined') {

    soundBtn.hidden = true;

}

const PROGRESSION = [
    {
        bass: 'D2',
        strings: ['A3', 'C#4', 'F#4', 'A4'],
        piano: ['F#4', 'A4', 'C#5', 'E5'],
        lead: 'C#5',
        ui: ['F#5', 'A5', 'C#6', 'E6']
    },
    {
        bass: 'B1',
        strings: ['F#3', 'A3', 'D4', 'F#4'],
        piano: ['D5', 'F#5', 'A4', 'C#5'],
        lead: 'D5',
        ui: ['D5', 'F#5', 'A5', 'C#6']
    },
    {
        bass: 'G2',
        strings: ['B3', 'D4', 'F#4', 'G4'],
        piano: ['B4', 'D5', 'F#5', 'G5'],
        lead: 'B4',
        ui: ['D5', 'F#5', 'G5', 'B5']
    },
    {
        bass: 'A1',
        strings: ['E3', 'A3', 'C#4', 'E4'],
        piano: ['C#5', 'E5', 'A5', 'E5'],
        lead: 'C#5',
        ui: ['C#5', 'E5', 'A5', 'C#6']
    }
];

const PIANO_PATTERNS = [
    [0, null, 2, 1, null, 3, 1, null],
    [0, 2, 1, null, 3, 1, 2, null],
    [0, 2, 1, 3, 2, 1, 3, 2]
];

const SECTION_PROFILES = {
    home: { pattern: 0, filter: 700, lead: -26, cello: -16 },
    trending: { pattern: 1, filter: 1000, lead: -20, cello: -16 },
    about: { pattern: 1, filter: 1300, lead: -20, cello: -12 },
    products: { pattern: 2, filter: 1800, lead: -18, cello: -14 }
};

const FILL_DURATION = 4000;

const PIANO_SAMPLES = {
    C2: 'C2.mp3', 'D#2': 'Ds2.mp3', 'F#2': 'Fs2.mp3', A2: 'A2.mp3',
    C3: 'C3.mp3', 'D#3': 'Ds3.mp3', 'F#3': 'Fs3.mp3', A3: 'A3.mp3',
    C4: 'C4.mp3', 'D#4': 'Ds4.mp3', 'F#4': 'Fs4.mp3', A4: 'A4.mp3',
    C5: 'C5.mp3', 'D#5': 'Ds5.mp3', 'F#5': 'Fs5.mp3', A5: 'A5.mp3'
};

const HOVER_GLOBAL_COOLDOWN = 130;
const HOVER_ELEMENT_COOLDOWN = 450;
const CLICK_COOLDOWN = 280;

const INTERACTIVE = '.btn, #nav-links a';

let audioReady = false;
let soundOn = false;
let busy = false;

let currentChord = PROGRESSION[0];
let chordStep = 0;
let pianoStep = 0;

let strings;
let stringsFilter;
let cello;
let lead;
let piano;
let uiBell;
let uiPanner;

let profile = SECTION_PROFILES.home;
let fillUntil = 0;
let bumpTimer;

let lastHover = 0;
let lastClick = 0;
const lastHoverByElement = new WeakMap();

function route(source, dry, send, output, reverb) {

    source.connect(new Tone.Gain(dry).connect(output));
    source.connect(new Tone.Gain(send).connect(reverb));

}

async function createPiano() {

    try {

        return await new Promise((resolve, reject) => {

            const sampler = new Tone.Sampler({
                urls: PIANO_SAMPLES,
                baseUrl: 'https://tonejs.github.io/audio/salamander/',
                release: 2.5,
                onload: () => resolve(sampler),
                onerror: reject
            });

            setTimeout(() => reject(new Error('timeout')), 10000);

        });

    } catch (error) {

        console.warn('Samples de piano indisponíveis, usando piano sintetizado:', error);

        const fallback = new Tone.PolySynth(Tone.FMSynth, {
            harmonicity: 2,
            modulationIndex: 1.2,
            oscillator: { type: 'sine' },
            envelope: { attack: 0.01, decay: 1.5, sustain: 0, release: 2 },
            modulation: { type: 'sine' },
            modulationEnvelope: { attack: 0.01, decay: 0.5, sustain: 0, release: 0.5 }
        });
        fallback.maxPolyphony = 8;

        return fallback;

    }

}

async function setupAudio() {

    await Tone.start();

    const limiter = new Tone.Limiter(-3).toDestination();
    const reverb = new Tone.Reverb({ decay: 9, wet: 1 }).connect(limiter);
    await reverb.ready;

    const vibrato = new Tone.Vibrato(5, 0.08);
    const chorus = new Tone.Chorus(3, 3, 0.5).start();
    stringsFilter = new Tone.Filter(900, 'lowpass');

    strings = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'fatsawtooth', count: 3, spread: 30 },
        envelope: { attack: 3, decay: 1, sustain: 0.8, release: 5 }
    });
    strings.maxPolyphony = 12;
    strings.volume.value = -22;
    strings.chain(vibrato, chorus, stringsFilter);
    route(stringsFilter, 0.6, 0.7, limiter, reverb);

    const celloFilter = new Tone.Filter(400, 'lowpass');

    cello = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 2, decay: 0.5, sustain: 0.8, release: 4 }
    });
    cello.volume.value = -16;
    cello.chain(celloFilter);
    route(celloFilter, 1, 0.2, limiter, reverb);

    const leadFilter = new Tone.Filter(2500, 'lowpass');

    lead = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 1.5, decay: 0.5, sustain: 0.6, release: 3 }
    });
    lead.volume.value = -24;
    lead.chain(new Tone.Vibrato(4.5, 0.12), leadFilter);
    route(leadFilter, 0.5, 0.8, limiter, reverb);

    piano = await createPiano();
    piano.volume.value = -6;
    route(piano, 0.8, 0.45, limiter, reverb);

    uiPanner = new Tone.Panner(0);

    uiBell = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 3.01,
        modulationIndex: 4,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.002, decay: 0.6, sustain: 0, release: 0.8 },
        modulation: { type: 'square' },
        modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.2 }
    });
    uiBell.maxPolyphony = 4;
    uiBell.volume.value = -16;

    const uiEcho = new Tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.35, wet: 0.35 });

    uiBell.chain(uiEcho, uiPanner);
    route(uiPanner, 0.9, 0.5, limiter, reverb);

    Tone.Transport.bpm.value = 58;

    new Tone.Loop((time) => {

        currentChord = PROGRESSION[chordStep++ % PROGRESSION.length];

        strings.triggerAttackRelease(currentChord.strings, '2m', time);
        cello.triggerAttackRelease(currentChord.bass, '2m', time);
        lead.triggerAttackRelease(currentChord.lead, '1m', time + 60 / 58);

    }, '2m').start(0);

    new Tone.Loop((time) => {

        const pattern = performance.now() < fillUntil ? PIANO_PATTERNS[2] : PIANO_PATTERNS[profile.pattern];
        const index = pattern[pianoStep++ % pattern.length];

        if (index === null) return;

        piano.triggerAttackRelease(
            currentChord.piano[index],
            '2n',
            time + Math.random() * 0.04,
            0.3 + Math.random() * 0.25
        );

    }, '4n').start(0);

    audioReady = true;
    applyProfile(profile, 0);

}

function applyProfile(next, seconds = 3) {

    profile = next;

    if (!audioReady) return;

    stringsFilter.frequency.rampTo(profile.filter, seconds);
    lead.volume.rampTo(profile.lead, seconds);
    cello.volume.rampTo(profile.cello, seconds);

}

const sectionObserver = new IntersectionObserver((entries) => {

    entries.forEach((entry) => {

        if (entry.isIntersecting && SECTION_PROFILES[entry.target.id]) {

            applyProfile(SECTION_PROFILES[entry.target.id]);

        }

    });

}, { rootMargin: '-50% 0px -50% 0px' });

Object.keys(SECTION_PROFILES).forEach((id) => {

    const section = document.getElementById(id);

    if (section) sectionObserver.observe(section);

});

function onBeat() {

    return Math.max(Tone.Transport.nextSubdivision('16n'), Tone.now());

}

function updateButton() {

    soundIcon.classList.toggle('fa-volume-high', soundOn);
    soundIcon.classList.toggle('fa-volume-xmark', !soundOn);
    soundBtn.classList.toggle('on', soundOn);
    soundBtn.setAttribute('aria-pressed', soundOn);
    soundBtn.setAttribute('aria-label', soundOn ? 'Desativar som' : 'Ativar som');

}

soundBtn.addEventListener('click', async () => {

    if (busy) return;
    busy = true;

    try {

        soundOn = !soundOn;

        if (soundOn) {

            if (!audioReady) await setupAudio();

            chordStep = 0;
            pianoStep = 0;

            Tone.Destination.mute = false;
            Tone.Destination.volume.value = -40;
            Tone.Destination.volume.rampTo(0, 3);
            Tone.Transport.start();

        } else {

            Tone.Destination.volume.rampTo(-60, 0.4);

            setTimeout(() => {

                if (soundOn) return;

                Tone.Destination.mute = true;
                Tone.Transport.stop();
                strings.releaseAll();
                piano.releaseAll();
                uiBell.releaseAll();

            }, 450);

        }

    } catch (error) {

        console.warn('Não foi possível iniciar o áudio:', error);
        soundOn = false;

    }

    updateButton();
    busy = false;

});

function noteFor(element) {

    const all = [...document.querySelectorAll(INTERACTIVE)];

    return currentChord.ui[all.indexOf(element) % currentChord.ui.length];

}

function panFor(element) {

    const rect = element.getBoundingClientRect();

    return ((rect.left + rect.width / 2) / window.innerWidth - 0.5) * 1.2;

}

document.addEventListener('pointerover', (event) => {

    if (!soundOn || !audioReady) return;

    const target = event.target.closest(INTERACTIVE);

    if (!target || target.contains(event.relatedTarget)) return;

    const now = performance.now();

    if (now - lastHover < HOVER_GLOBAL_COOLDOWN) return;
    if (now - (lastHoverByElement.get(target) || 0) < HOVER_ELEMENT_COOLDOWN) return;

    lastHover = now;
    lastHoverByElement.set(target, now);

    uiPanner.pan.value = panFor(target);
    uiBell.triggerAttackRelease(noteFor(target), '16n', onBeat(), 0.6);

});

document.addEventListener('click', (event) => {

    if (!soundOn || !audioReady) return;

    const target = event.target.closest(INTERACTIVE);

    if (!target) return;

    const now = performance.now();

    if (now - lastClick < CLICK_COOLDOWN) return;
    lastClick = now;

    uiPanner.pan.value = panFor(target);

    const start = onBeat();
    const step = Tone.Time('16n').toSeconds();

    currentChord.ui.forEach((note, index) => {

        uiBell.triggerAttackRelease(note, '8n', start + index * step, 0.5 + index * 0.08);

    });

    fillUntil = now + FILL_DURATION;

    stringsFilter.frequency.rampTo(profile.filter + 1200, 0.2);

    clearTimeout(bumpTimer);
    bumpTimer = setTimeout(() => stringsFilter.frequency.rampTo(profile.filter, 2.5), 700);

});
