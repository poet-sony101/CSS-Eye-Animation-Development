# 👁️ Eye Animation Studio Pro (Next-Gen)

A state-of-the-art interactive CSS & JavaScript eye animation studio inspired by [eye-animations.vercel.app](https://eye-animations.vercel.app/), re-architected from the ground up with high-fidelity physics, multi-layer corneal optics, 3D head parallax, and character interactivity.

---

## ✨ Features & Upgrades Over Original

### 1. 🧬 Biomechanical & Optical Realism
* **Spring-Damped Lerp Physics**: Replaces robotic snapping with organic inertia, adjustable tracking smoothness, and natural deceleration.
* **Corneal 3D Parallax**: Specular glints (main light bounce + fill glint) shift in counter-parallax relative to the iris to simulate looking through a convex 3D glass cornea.
* **Micro-Saccades (Physiological Tremor)**: Realistic involuntary micro-movements when holding gaze on a point.
* **Proximity Pupil Dilation**: Pupils expand organically when the cursor gets close (focus/curiosity response) and constrict when light/shock hits.
* **Anatomical Eyelid Tracking**: Upper eyelids automatically lower slightly when the eyes look down, mimicking biological eyelid movement.

### 2. 🎭 Elevated Character Art (The Duo: Kai & Maya)
* **Kai (Male Avatar)**: Sculpted hair with dimensional depth, responsive eyebrows that express emotion, 3D shaded nose bridge, and expressive mouth.
* **Maya (Female Avatar)**: Voluminous wavy hair layers, gold hoop earrings, high-fashion arched brows, dramatic curved eyelashes/eyeliner, and glossy lips.
* **3D Perspective Head Parallax**: The entire head rig rotates smoothly on the X and Y axes (`perspective(900px) rotateY(...) rotateX(...) translateZ(...)`) as the cursor navigates across the screen.

### 3. 🕹️ Multi-Character Modes
* **Duo Pro**: Upgraded, modern realization of the original duo with customizable iris colors and emotional expressions.
* **Cyber Mecha Oculus**: Futuristic carbon-fiber ocular chassis with revolving HUD reticles, lock-on coordinates, aperture blades, and laser tracking sensors.
* **Mystic Feline**: Cat character with vertical slit pupils that dilate upon proximity, twitching ears, whiskers, and glowing amber irises.
* **Minimalist Modern**: Ultra-clean geometric orbs with silky spring physics.

### 4. 🎛️ Interactive Studio Dock & Controls
* **Action Triggers**:
  * **Blink**: Manual blink cycle with realistic double-blink physics.
  * **Wink**: Playful sequential winking.
  * **Look Together**: Kai and Maya look at each other, smile, and blush!
  * **Surprise!**: Eyebrows shoot up, mouth drops, and pupils constrict in shock.
* **Studio Drawer**:
  * Real-time iris color swatches + custom color pickers.
  * Smoothness (inertia) slider.
  * Pupil scale slider.
  * 3D head tilt strength slider.
  * Toggles: Idle Auto-Roam, Micro-Saccades, Proximity Dilation, Sound Effects.
* **Zero-Dependency Audio Synthesizer**: Built with Web Audio API for organic pops, cyber servos, and feline purrs (mute by default with 1-click toggle).
* **Theme Modes**: One-click toggle between Warm Daylight and Midnight Dark mode.

---

## 🚀 How to Run

1. Simply double-click **`Launch.bat`** or open **`index.html`** in any modern web browser (Chrome, Edge, Firefox, Brave, Safari).
2. Or use the desktop shortcut created on your Windows Desktop: **`Eye Animation Pro.lnk`**.
3. Works completely offline with zero installation or build steps.
