/**
 * ============================================================================
 * EYE ANIMATION STUDIO PRO — JAVASCRIPT ENGINE
 * Advanced Biomechanical Eye Physics, 3D Parallax & Interactive Dynamics
 * ============================================================================
 */

(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // APPLICATION STATE
    // -------------------------------------------------------------------------
    const state = {
        mode: 'duo', // 'duo' | 'cyber' | 'feline' | 'minimal'
        mouse: {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
            targetX: window.innerWidth / 2,
            targetY: window.innerHeight / 2,
            lastMoved: Date.now(),
            isIdle: false
        },
        idleGaze: {
            x: window.innerWidth / 2,
            y: window.innerHeight / 2,
            nextChange: Date.now() + 2500
        },
        settings: {
            inertia: 0.12,
            pupilSize: 1.0,
            parallaxIntensity: 1.0,
            autoRoam: true,
            saccades: true,
            proximityDilation: true,
            audioEnabled: false,
            isDark: false
        },
        isSurprised: false,
        isLookingAtEachOther: false,
        rafId: null
    };

    // -------------------------------------------------------------------------
    // DOM REFERENCES
    // -------------------------------------------------------------------------
    const dom = {
        body: document.body,
        stage: document.getElementById('stageViewport'),
        ambientGlow: document.getElementById('ambientGlow'),
        cursorFollower: document.getElementById('cursorFollower'),
        trackingStatus: document.getElementById('trackingStatus'),
        statusText: document.getElementById('statusText'),
        hudCoords: document.getElementById('hudCoords'),

        // View Mode Containers
        modeDuo: document.getElementById('modeDuo'),
        modeCyber: document.getElementById('modeCyber'),
        modeFeline: document.getElementById('modeFeline'),
        modeMinimal: document.getElementById('modeMinimal'),

        // Characters & Rigs
        headKai: document.getElementById('headKai'),
        headMaya: document.getElementById('headMaya'),
        kaiMouth: document.getElementById('kaiMouth'),
        mayaMouth: document.getElementById('mayaMouth'),
        kaiBrowL: document.getElementById('kaiBrowL'),
        kaiBrowR: document.getElementById('kaiBrowR'),
        mayaBrowL: document.getElementById('mayaBrowL'),
        mayaBrowR: document.getElementById('mayaBrowR'),
        catEarL: document.getElementById('catEarL'),
        catEarR: document.getElementById('catEarR'),

        // Eye Sockets
        eyes: document.querySelectorAll('.eye-socket, .cyber-eye-frame, .minimal-orb'),

        // Header Buttons
        audioToggle: document.getElementById('audioToggle'),
        themeToggle: document.getElementById('themeToggle'),
        fullscreenToggle: document.getElementById('fullscreenToggle'),

        // Mode Chips
        modeChips: document.querySelectorAll('.mode-chip'),

        // Action Buttons
        btnBlink: document.getElementById('btnBlink'),
        btnWink: document.getElementById('btnWink'),
        btnLookEachOther: document.getElementById('btnLookEachOther'),
        btnSurprise: document.getElementById('btnSurprise'),

        // Settings Drawer & Controls
        btnToggleSettings: document.getElementById('btnToggleSettings'),
        btnCloseDrawer: document.getElementById('btnCloseDrawer'),
        settingsDrawer: document.getElementById('settingsDrawer'),
        colorSwatches: document.querySelectorAll('.color-swatch'),
        kaiColorInput: document.getElementById('kaiColorInput'),
        mayaColorInput: document.getElementById('mayaColorInput'),
        sliderInertia: document.getElementById('sliderInertia'),
        valInertia: document.getElementById('valInertia'),
        sliderPupilSize: document.getElementById('sliderPupilSize'),
        valPupilSize: document.getElementById('valPupilSize'),
        sliderParallax: document.getElementById('sliderParallax'),
        valParallax: document.getElementById('valParallax'),
        toggleAutoRoam: document.getElementById('toggleAutoRoam'),
        toggleSaccades: document.getElementById('toggleSaccades'),
        toggleDilation: document.getElementById('toggleDilation'),
        toggleAudio: document.getElementById('toggleAudio'),
        btnResetSettings: document.getElementById('btnResetSettings')
    };

    // -------------------------------------------------------------------------
    // PROCEDURAL AUDIO SYNTHESIZER (WEB AUDIO API — ZERO ASSETS)
    // -------------------------------------------------------------------------
    let audioCtx = null;

    function getAudioContext() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
            }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    const soundEngine = {
        playBlink: function () {
            if (!state.settings.audioEnabled) return;
            const ctx = getAudioContext();
            if (!ctx) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.08);

            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.08);
        },

        playServo: function () {
            if (!state.settings.audioEnabled || state.mode !== 'cyber') return;
            const ctx = getAudioContext();
            if (!ctx) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(800, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.06);

            gain.gain.setValueAtTime(0.03, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.06);
        },

        playPurr: function () {
            if (!state.settings.audioEnabled) return;
            const ctx = getAudioContext();
            if (!ctx) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(280, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(560, ctx.currentTime + 0.12);

            gain.gain.setValueAtTime(0.06, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start();
            osc.stop(ctx.currentTime + 0.12);
        }
    };

    // -------------------------------------------------------------------------
    // EYE INSTANCE TRACKING CACHE
    // -------------------------------------------------------------------------
    const eyeInstances = [];

    function initEyeInstances() {
        eyeInstances.length = 0;
        dom.eyes.forEach((socket) => {
            const irisAssembly = socket.querySelector('.iris-assembly');
            const pupil = socket.querySelector('.pupil');
            const glints = socket.querySelectorAll('.glint');
            const eyelidTop = socket.querySelector('.eyelid-top');
            const eyelidBottom = socket.querySelector('.eyelid-bottom');

            eyeInstances.push({
                element: socket,
                irisAssembly,
                pupil,
                glints,
                eyelidTop,
                eyelidBottom,
                character: socket.dataset.character || 'kai',
                side: socket.dataset.side || 'left',
                currentX: 0,
                currentY: 0,
                currentPupilScale: 1.0,
                saccadeOffsetX: 0,
                saccadeOffsetY: 0
            });
        });
    }

    // -------------------------------------------------------------------------
    // INPUT LISTENERS & MOUSE INTERACTION
    // -------------------------------------------------------------------------
    function onPointerMove(e) {
        state.mouse.targetX = e.clientX;
        state.mouse.targetY = e.clientY;
        state.mouse.lastMoved = Date.now();

        if (state.mouse.isIdle) {
            state.mouse.isIdle = false;
            dom.statusText.textContent = 'Tracking Mouse';
            dom.trackingStatus.style.opacity = '1';
        }

        // Move subtle cursor follower
        if (dom.cursorFollower) {
            dom.cursorFollower.style.left = `${e.clientX}px`;
            dom.cursorFollower.style.top = `${e.clientY}px`;
        }

        // Cyber HUD Coordinates
        if (dom.hudCoords && state.mode === 'cyber') {
            dom.hudCoords.textContent = `X: ${String(Math.round(e.clientX)).padStart(3, '0')} | Y: ${String(Math.round(e.clientY)).padStart(3, '0')}`;
        }
    }

    function onTouchMove(e) {
        if (e.touches && e.touches.length > 0) {
            const touch = e.touches[0];
            onPointerMove(touch);
        }
    }

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('touchstart', onTouchMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    // -------------------------------------------------------------------------
    // ANIMATION & PHYSICS ENGINE LOOP
    // -------------------------------------------------------------------------
    let lastTime = performance.now();

    function renderLoop(time) {
        const delta = Math.min((time - lastTime) / 1000, 0.1);
        lastTime = time;

        const now = Date.now();

        // 1. Check Idle / Auto-Roam
        if (state.settings.autoRoam && (now - state.mouse.lastMoved > 3000)) {
            if (!state.mouse.isIdle) {
                state.mouse.isIdle = true;
                dom.statusText.textContent = 'Auto-Roam (Idle)';
                dom.trackingStatus.style.opacity = '0.7';
            }

            if (now > state.idleGaze.nextChange) {
                // Pick a new spontaneous gaze target
                const cx = window.innerWidth / 2;
                const cy = window.innerHeight / 2;

                // Random target around screen center
                state.idleGaze.x = cx + (Math.random() - 0.5) * (window.innerWidth * 0.6);
                state.idleGaze.y = cy + (Math.random() - 0.5) * (window.innerHeight * 0.4);

                // Set next gaze shift interval (between 1.5s and 4.2s)
                state.idleGaze.nextChange = now + 1500 + Math.random() * 2700;

                // Chance to look at each other during idle
                if (Math.random() < 0.25 && state.mode === 'duo') {
                    triggerLookTogether(1200);
                }
            }

            state.mouse.targetX = state.idleGaze.x;
            state.mouse.targetY = state.idleGaze.y;
        }

        // 2. Smooth Mouse Interpolation (Spring Lerp)
        const inertia = state.settings.inertia;
        state.mouse.x += (state.mouse.targetX - state.mouse.x) * inertia;
        state.mouse.y += (state.mouse.targetY - state.mouse.y) * inertia;

        // 3. Update 3D Head Parallax
        updateHeadParallax();

        // 4. Update Eye Optics & Pupils
        updateEyes(time);

        // 5. Loop
        state.rafId = requestAnimationFrame(renderLoop);
    }

    // -------------------------------------------------------------------------
    // 3D HEAD PARALLAX CONTROLLER
    // -------------------------------------------------------------------------
    function updateHeadParallax() {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const intensity = state.settings.parallaxIntensity / 100;

        const normX = (state.mouse.x - cx) / cx; // -1 to 1
        const normY = (state.mouse.y - cy) / cy; // -1 to 1

        if (state.mode === 'duo') {
            // Kai Head Tilt
            if (dom.headKai) {
                const rotY = normX * 18 * intensity;
                const rotX = -normY * 12 * intensity;
                dom.headKai.style.transform = `perspective(900px) rotateY(${rotY}deg) rotateX(${rotX}deg) translateZ(10px)`;
            }

            // Maya Head Tilt
            if (dom.headMaya) {
                const rotY = normX * 16 * intensity;
                const rotX = -normY * 14 * intensity;
                dom.headMaya.style.transform = `perspective(900px) rotateY(${rotY}deg) rotateX(${rotX}deg) translateZ(10px)`;
            }

            // Interactive Eyebrows Tilt
            if (dom.kaiBrowL && dom.kaiBrowR) {
                const browShift = normY * 3;
                dom.kaiBrowL.style.transform = `rotate(${4 + normX * 4}deg) translateY(${browShift}px)`;
                dom.kaiBrowR.style.transform = `rotate(${-4 + normX * 4}deg) translateY(${browShift}px)`;
            }

            if (dom.mayaBrowL && dom.mayaBrowR) {
                const browShift = normY * 3;
                dom.mayaBrowL.style.transform = `rotate(${8 + normX * 3}deg) translateY(${-2 + browShift}px)`;
                dom.mayaBrowR.style.transform = `rotate(${-8 + normX * 3}deg) translateY(${-2 + browShift}px)`;
            }
        } else if (state.mode === 'feline') {
            // Feline Ears React to Cursor Direction
            if (dom.catEarL && dom.catEarR) {
                const earShift = normX * 8;
                dom.catEarL.style.transform = `rotate(${-18 + earShift}deg)`;
                dom.catEarR.style.transform = `rotate(${18 + earShift}deg)`;
            }
        }
    }

    // -------------------------------------------------------------------------
    // EYE TRACKING & PUPIL DYNAMICS
    // -------------------------------------------------------------------------
    function updateEyes(time) {
        eyeInstances.forEach((eye) => {
            if (!eye.irisAssembly) return;

            const rect = eye.element.getBoundingClientRect();
            const eyeCenterX = rect.left + rect.width / 2;
            const eyeCenterY = rect.top + rect.height / 2;

            let targetX = state.mouse.x;
            let targetY = state.mouse.y;

            // Override target if "Look at Each Other" is active
            if (state.isLookingAtEachOther) {
                if (eye.character === 'kai') {
                    targetX = eyeCenterX + 400; // Look right toward Maya
                    targetY = eyeCenterY;
                } else if (eye.character === 'maya') {
                    targetX = eyeCenterX - 400; // Look left toward Kai
                    targetY = eyeCenterY;
                }
            }

            const dx = targetX - eyeCenterX;
            const dy = targetY - eyeCenterY;
            const dist = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);

            // Compute Maximum Iris Travel Distance
            const socketRadius = rect.width / 2;
            const irisRadius = (eye.irisAssembly.offsetWidth || 36) / 2;
            const maxTravel = Math.max((socketRadius - irisRadius) * 1.05 + 2, 6);

            // Distance travel clamped naturally
            const travelDist = Math.min(dist * 0.12, maxTravel);
            let destX = Math.cos(angle) * travelDist;
            let destY = Math.sin(angle) * travelDist;

            // Micro-Saccades (Involuntary Physiological Jitter)
            if (state.settings.saccades && !state.isLookingAtEachOther) {
                const saccadeFreq = time * 0.003 + (eye.side === 'left' ? 0 : 1.5);
                eye.saccadeOffsetX = Math.sin(saccadeFreq * 2.3) * 0.35;
                eye.saccadeOffsetY = Math.cos(saccadeFreq * 1.8) * 0.35;
                destX += eye.saccadeOffsetX;
                destY += eye.saccadeOffsetY;
            }

            // Smooth Interpolation
            eye.currentX += (destX - eye.currentX) * state.settings.inertia;
            eye.currentY += (destY - eye.currentY) * state.settings.inertia;

            // Apply Iris Translation
            eye.irisAssembly.style.transform = `translate(${eye.currentX.toFixed(2)}px, ${eye.currentY.toFixed(2)}px)`;

            // 3D Cornea Parallax on Glints (Move slightly opposite to eye rotation)
            eye.glints.forEach((glint) => {
                const glintParallaxX = -eye.currentX * 0.18;
                const glintParallaxY = -eye.currentY * 0.18;
                glint.style.transform = `translate(${glintParallaxX.toFixed(2)}px, ${glintParallaxY.toFixed(2)}px)`;
            });

            // Anatomical Eyelid Tracking (Lids move with vertical gaze)
            if (eye.eyelidTop && !eye.element.classList.contains('blink')) {
                // When looking down, upper eyelid lowers naturally
                const lidDownOffset = Math.max(eye.currentY * 1.8, 0);
                eye.eyelidTop.style.transform = `translateY(calc(-100% + ${lidDownOffset.toFixed(1)}px))`;
            }

            // Pupil Dilation / Constriction
            if (eye.pupil) {
                let targetPupilScale = state.settings.pupilSize;

                // Proximity dilation (dilates when cursor is very close)
                if (state.settings.proximityDilation && dist < 220) {
                    const proximityFactor = 1 - (dist / 220);
                    targetPupilScale *= (1 + proximityFactor * 0.35);
                }

                if (state.isSurprised) {
                    targetPupilScale *= 0.75; // Pupil constricts during shock/surprise
                }

                eye.currentPupilScale += (targetPupilScale - eye.currentPupilScale) * 0.15;
                eye.pupil.style.transform = `scale(${eye.currentPupilScale.toFixed(3)})`;
            }
        });
    }

    // -------------------------------------------------------------------------
    // ORGANIC BLINKING ENGINE
    // -------------------------------------------------------------------------
    function triggerBlink(element, duration = 140) {
        if (!element) return;
        element.classList.add('blink');
        soundEngine.playBlink();

        setTimeout(() => {
            element.classList.remove('blink');
        }, duration);
    }

    function blinkAll(duration = 140) {
        dom.eyes.forEach((eye) => {
            triggerBlink(eye, duration);
        });
    }

    function scheduleRandomBlink() {
        const nextBlinkDelay = 2500 + Math.random() * 3500; // 2.5s to 6s
        setTimeout(() => {
            // Chance of double-blink (18% probability)
            const isDouble = Math.random() < 0.18;

            blinkAll(130);

            if (isDouble) {
                setTimeout(() => {
                    blinkAll(110);
                }, 220);
            }

            scheduleRandomBlink();
        }, nextBlinkDelay);
    }

    scheduleRandomBlink();

    // -------------------------------------------------------------------------
    // EMOTIONAL & INTERACTIVE ACTIONS
    // -------------------------------------------------------------------------
    function triggerWink() {
        // Wink Kai's right eye, and Maya's left eye
        const kaiEyeR = document.getElementById('kaiEyeR');
        const mayaEyeL = document.getElementById('mayaEyeL');

        if (kaiEyeR) triggerBlink(kaiEyeR, 260);
        setTimeout(() => {
            if (mayaEyeL) triggerBlink(mayaEyeL, 260);
        }, 120);
    }

    function triggerLookTogether(duration = 2000) {
        if (state.isLookingAtEachOther) return;
        state.isLookingAtEachOther = true;

        dom.statusText.textContent = 'Looking Together ❤️';

        // Smile mouths
        if (dom.kaiMouth) dom.kaiMouth.style.transform = 'scale(1.15) translateY(-2px)';
        if (dom.mayaMouth) dom.mayaMouth.style.transform = 'scale(1.2) translateY(-2px)';

        setTimeout(() => {
            state.isLookingAtEachOther = false;
            dom.statusText.textContent = 'Tracking Mouse';
            if (dom.kaiMouth) dom.kaiMouth.style.transform = '';
            if (dom.mayaMouth) dom.mayaMouth.style.transform = '';
        }, duration);
    }

    function triggerSurprise(duration = 1800) {
        if (state.isSurprised) return;
        state.isSurprised = true;
        dom.statusText.textContent = 'Surprise! 😲';

        // Eyebrows shoot up
        if (dom.kaiBrowL) dom.kaiBrowL.style.transform = 'translateY(-14px) rotate(8deg)';
        if (dom.kaiBrowR) dom.kaiBrowR.style.transform = 'translateY(-14px) rotate(-8deg)';
        if (dom.mayaBrowL) dom.mayaBrowL.style.transform = 'translateY(-16px) rotate(14deg)';
        if (dom.mayaBrowR) dom.mayaBrowR.style.transform = 'translateY(-16px) rotate(-14deg)';

        // Mouths drop open
        if (dom.kaiMouth) {
            dom.kaiMouth.style.height = '32px';
            dom.kaiMouth.style.borderRadius = '50%';
        }
        if (dom.mayaMouth) {
            dom.mayaMouth.style.height = '34px';
            dom.mayaMouth.style.borderRadius = '50%';
        }

        soundEngine.playPurr();

        setTimeout(() => {
            state.isSurprised = false;
            dom.statusText.textContent = 'Tracking Mouse';
            if (dom.kaiBrowL) dom.kaiBrowL.style.transform = '';
            if (dom.kaiBrowR) dom.kaiBrowR.style.transform = '';
            if (dom.mayaBrowL) dom.mayaBrowL.style.transform = '';
            if (dom.mayaBrowR) dom.mayaBrowR.style.transform = '';
            if (dom.kaiMouth) {
                dom.kaiMouth.style.height = '';
                dom.kaiMouth.style.borderRadius = '';
            }
            if (dom.mayaMouth) {
                dom.mayaMouth.style.height = '';
                dom.mayaMouth.style.borderRadius = '';
            }
        }, duration);
    }

    // -------------------------------------------------------------------------
    // CLICK EVENTS ON CHARACTERS & EYES
    // -------------------------------------------------------------------------
    dom.eyes.forEach((socket) => {
        socket.addEventListener('click', (e) => {
            e.stopPropagation();
            triggerBlink(socket, 220);
        });
    });

    if (dom.kaiMouth) {
        dom.kaiMouth.addEventListener('click', () => {
            dom.kaiMouth.style.transform = 'scale(1.25)';
            soundEngine.playPurr();
            setTimeout(() => { dom.kaiMouth.style.transform = ''; }, 300);
        });
    }

    if (dom.mayaMouth) {
        dom.mayaMouth.addEventListener('click', () => {
            dom.mayaMouth.style.transform = 'scale(1.25)';
            soundEngine.playPurr();
            setTimeout(() => { dom.mayaMouth.style.transform = ''; }, 300);
        });
    }

    // -------------------------------------------------------------------------
    // MODE SWITCHER
    // -------------------------------------------------------------------------
    function setMode(modeKey) {
        state.mode = modeKey;
        dom.body.setAttribute('data-mode', modeKey);

        // Hide all views
        [dom.modeDuo, dom.modeCyber, dom.modeFeline, dom.modeMinimal].forEach((el) => {
            if (el) el.style.display = 'none';
        });

        // Show target view
        if (modeKey === 'duo') dom.modeDuo.style.display = 'flex';
        else if (modeKey === 'cyber') dom.modeCyber.style.display = 'flex';
        else if (modeKey === 'feline') dom.modeFeline.style.display = 'flex';
        else if (modeKey === 'minimal') dom.modeMinimal.style.display = 'flex';

        // Update active chip
        dom.modeChips.forEach((chip) => {
            chip.classList.toggle('active', chip.dataset.target === modeKey);
        });

        // Refresh eye instances cache
        initEyeInstances();

        // Sound feedback
        if (modeKey === 'cyber') soundEngine.playServo();
        else soundEngine.playPurr();
    }

    dom.modeChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            setMode(chip.dataset.target);
        });
    });

    // -------------------------------------------------------------------------
    // BUTTON HANDLERS
    // -------------------------------------------------------------------------
    dom.btnBlink.addEventListener('click', () => blinkAll(140));
    dom.btnWink.addEventListener('click', triggerWink);
    dom.btnLookEachOther.addEventListener('click', () => triggerLookTogether(2200));
    dom.btnSurprise.addEventListener('click', () => triggerSurprise(1800));

    // Audio Toggle
    function toggleAudio() {
        state.settings.audioEnabled = !state.settings.audioEnabled;
        const soundOn = dom.audioToggle.querySelector('.icon-sound-on');
        const soundOff = dom.audioToggle.querySelector('.icon-sound-off');

        if (state.settings.audioEnabled) {
            getAudioContext();
            soundOn.style.display = 'block';
            soundOff.style.display = 'none';
            dom.toggleAudio.checked = true;
            soundEngine.playBlink();
        } else {
            soundOn.style.display = 'none';
            soundOff.style.display = 'block';
            dom.toggleAudio.checked = false;
        }
    }

    dom.audioToggle.addEventListener('click', toggleAudio);
    dom.toggleAudio.addEventListener('change', (e) => {
        state.settings.audioEnabled = e.target.checked;
        const soundOn = dom.audioToggle.querySelector('.icon-sound-on');
        const soundOff = dom.audioToggle.querySelector('.icon-sound-off');
        soundOn.style.display = state.settings.audioEnabled ? 'block' : 'none';
        soundOff.style.display = state.settings.audioEnabled ? 'none' : 'block';
        if (state.settings.audioEnabled) getAudioContext();
    });

    // Theme Toggle (Dark / Light)
    function toggleTheme() {
        state.settings.isDark = !state.settings.isDark;
        dom.body.classList.toggle('theme-dark', state.settings.isDark);
        dom.body.classList.toggle('theme-warm', !state.settings.isDark);
    }
    dom.themeToggle.addEventListener('click', toggleTheme);

    // Fullscreen Toggle
    dom.fullscreenToggle.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else {
            document.exitFullscreen().catch(() => {});
        }
    });

    // -------------------------------------------------------------------------
    // STUDIO CONTROLS DRAWER
    // -------------------------------------------------------------------------
    dom.btnToggleSettings.addEventListener('click', () => {
        dom.settingsDrawer.classList.toggle('open');
    });

    dom.btnCloseDrawer.addEventListener('click', () => {
        dom.settingsDrawer.classList.remove('open');
    });

    // Color Swatches
    dom.colorSwatches.forEach((swatch) => {
        swatch.addEventListener('click', () => {
            dom.colorSwatches.forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');

            const kaiColor = swatch.dataset.kai;
            const mayaColor = swatch.dataset.maya;

            setEyeColors(kaiColor, mayaColor);
            dom.kaiColorInput.value = kaiColor;
            dom.mayaColorInput.value = mayaColor;
        });
    });

    function setEyeColors(kaiColor, mayaColor) {
        document.querySelectorAll('#charKai .iris').forEach(iris => {
            iris.style.setProperty('--iris-base', kaiColor);
            iris.style.setProperty('--iris-accent', lightenColor(kaiColor, 20));
        });
        document.querySelectorAll('#charMaya .iris').forEach(iris => {
            iris.style.setProperty('--iris-base', mayaColor);
            iris.style.setProperty('--iris-accent', lightenColor(mayaColor, 20));
        });
    }

    dom.kaiColorInput.addEventListener('input', (e) => {
        setEyeColors(e.target.value, dom.mayaColorInput.value);
    });

    dom.mayaColorInput.addEventListener('input', (e) => {
        setEyeColors(dom.kaiColorInput.value, e.target.value);
    });

    function lightenColor(col, amt) {
        return col; // Fallback or custom CSS filter
    }

    // Sliders
    dom.sliderInertia.addEventListener('input', (e) => {
        state.settings.inertia = parseFloat(e.target.value);
        dom.valInertia.textContent = state.settings.inertia.toFixed(2);
    });

    dom.sliderPupilSize.addEventListener('input', (e) => {
        state.settings.pupilSize = parseFloat(e.target.value);
        dom.valPupilSize.textContent = `${state.settings.pupilSize.toFixed(2)}x`;
        document.documentElement.style.setProperty('--pupil-scale', state.settings.pupilSize);
    });

    dom.sliderParallax.addEventListener('input', (e) => {
        state.settings.parallaxIntensity = parseFloat(e.target.value);
        dom.valParallax.textContent = `${Math.round(state.settings.parallaxIntensity)}%`;
    });

    // Switches
    dom.toggleAutoRoam.addEventListener('change', (e) => {
        state.settings.autoRoam = e.target.checked;
    });

    dom.toggleSaccades.addEventListener('change', (e) => {
        state.settings.saccades = e.target.checked;
    });

    dom.toggleDilation.addEventListener('change', (e) => {
        state.settings.proximityDilation = e.target.checked;
    });

    // Reset Defaults
    dom.btnResetSettings.addEventListener('click', () => {
        state.settings.inertia = 0.12;
        state.settings.pupilSize = 1.0;
        state.settings.parallaxIntensity = 100;
        state.settings.autoRoam = true;
        state.settings.saccades = true;
        state.settings.proximityDilation = true;

        dom.sliderInertia.value = 0.12;
        dom.valInertia.textContent = '0.12';
        dom.sliderPupilSize.value = 1.0;
        dom.valPupilSize.textContent = '1.0x';
        dom.sliderParallax.value = 100;
        dom.valParallax.textContent = '100%';

        dom.toggleAutoRoam.checked = true;
        dom.toggleSaccades.checked = true;
        dom.toggleDilation.checked = true;

        setEyeColors('#6366f1', '#ec4899');
        dom.kaiColorInput.value = '#6366f1';
        dom.mayaColorInput.value = '#ec4899';
    });

    // -------------------------------------------------------------------------
    // INITIALIZATION
    // -------------------------------------------------------------------------
    initEyeInstances();
    requestAnimationFrame(renderLoop);

    // Initial warm greeting blink
    setTimeout(() => {
        blinkAll(160);
    }, 600);

})();
