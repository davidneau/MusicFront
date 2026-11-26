<template>
    <!--
        Décor d'arrière-plan « Frutiger Metro » : volontairement kitsch.
        Halos flous, rubans de lumière, bulles brillantes, étincelles.
        Purement décoratif : invisible pour les lecteurs d'écran, ne capte aucun clic.
    -->
    <div class="ms-decor" :class="{ 'ms-decor--dimmed': dimmed }" aria-hidden="true">
        <span class="ms-decor__glow ms-decor__glow--magenta"></span>
        <span class="ms-decor__glow ms-decor__glow--orange"></span>
        <span class="ms-decor__glow ms-decor__glow--violet"></span>

        <svg class="ms-decor__ribbons" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
            <defs>
                <linearGradient id="msRibbonWarm" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="#8B2FC9" stop-opacity="0" />
                    <stop offset="0.25" stop-color="#EC008C" />
                    <stop offset="0.65" stop-color="#F7941D" />
                    <stop offset="1" stop-color="#FFD27A" stop-opacity="0" />
                </linearGradient>
                <linearGradient id="msRibbonCool" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="#EC008C" stop-opacity="0" />
                    <stop offset="0.4" stop-color="#8B2FC9" />
                    <stop offset="1" stop-color="#EC008C" stop-opacity="0.2" />
                </linearGradient>
                <linearGradient id="msRibbonCore" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stop-color="#fff" stop-opacity="0" />
                    <stop offset="0.45" stop-color="#fff" stop-opacity="0.95" />
                    <stop offset="0.8" stop-color="#FFD9EC" stop-opacity="0.7" />
                    <stop offset="1" stop-color="#fff" stop-opacity="0" />
                </linearGradient>
                <filter id="msGlow" x="-20%" y="-50%" width="140%" height="200%">
                    <feGaussianBlur stdDeviation="26" />
                </filter>
                <filter id="msSoft" x="-10%" y="-50%" width="120%" height="200%">
                    <feGaussianBlur stdDeviation="4" />
                </filter>

                <path id="msSwooshLow" d="M -150 900 C 250 690, 650 1030, 1050 820 S 1550 560, 1800 650" />
                <path id="msSwooshLower" d="M -100 990 C 400 820, 820 1070, 1220 905 S 1620 760, 1800 830" />
                <path id="msSwooshHigh" d="M 860 -90 C 1060 130, 1290 40, 1760 270" />
            </defs>

            <!-- grand ruban du bas : halo, bande, fibres, cœur brillant -->
            <g class="ms-decor__swoosh">
                <use href="#msSwooshLow" fill="none" stroke="url(#msRibbonWarm)" stroke-width="120" opacity="0.32" filter="url(#msGlow)" />
                <use href="#msSwooshLow" fill="none" stroke="url(#msRibbonWarm)" stroke-width="34" opacity="0.45" filter="url(#msSoft)" />
                <use href="#msSwooshLow" fill="none" stroke="url(#msRibbonWarm)" stroke-width="1.2" opacity="0.55" transform="translate(0 -22)" />
                <use href="#msSwooshLow" fill="none" stroke="url(#msRibbonWarm)" stroke-width="1" opacity="0.45" transform="translate(0 -38)" />
                <use href="#msSwooshLow" fill="none" stroke="url(#msRibbonWarm)" stroke-width="1" opacity="0.4" transform="translate(0 20)" />
                <use href="#msSwooshLow" fill="none" stroke="url(#msRibbonCore)" stroke-width="3" />
            </g>

            <!-- second ruban, plus bas et plus chaud -->
            <g class="ms-decor__swoosh">
                <use href="#msSwooshLower" fill="none" stroke="url(#msRibbonWarm)" stroke-width="70" opacity="0.25" filter="url(#msGlow)" />
                <use href="#msSwooshLower" fill="none" stroke="url(#msRibbonWarm)" stroke-width="1.4" opacity="0.7" />
                <use href="#msSwooshLower" fill="none" stroke="url(#msRibbonWarm)" stroke-width="1" opacity="0.35" transform="translate(0 -14)" />
            </g>

            <!-- ruban violet en haut à droite -->
            <g class="ms-decor__swoosh">
                <use href="#msSwooshHigh" fill="none" stroke="url(#msRibbonCool)" stroke-width="90" opacity="0.35" filter="url(#msGlow)" />
                <use href="#msSwooshHigh" fill="none" stroke="url(#msRibbonCool)" stroke-width="1.2" opacity="0.7" transform="translate(0 16)" />
                <use href="#msSwooshHigh" fill="none" stroke="url(#msRibbonCore)" stroke-width="2" opacity="0.8" />
            </g>
        </svg>

        <span
            v-for="(bubble, index) in bubbles"
            :key="'b' + index"
            class="ms-decor__bubble"
            :style="{ '--x': bubble.x, '--y': bubble.y, '--s': bubble.s, '--d': bubble.d }"
        ></span>

        <svg
            v-for="(spark, index) in sparkles"
            :key="'s' + index"
            class="ms-decor__sparkle"
            :style="{ '--x': spark.x, '--y': spark.y, '--s': spark.s, '--delay': spark.delay }"
            viewBox="0 0 40 40"
        >
            <path d="M20 0C21 14 26 19 40 20C26 21 21 26 20 40C19 26 14 21 0 20C14 19 19 14 20 0Z" />
        </svg>
    </div>
</template>

<script>
export default {
    name: "BackgroundDecor",
    props: {
        // lecteur en plein écran : un voile sombre et flou couvre tout l'écran, bandeau compris
        dimmed: { type: Boolean, default: false }
    },
    data() {
        return {
            // positions en % de l'écran, tailles en vmin, durées de flottement
            bubbles: [
                { x: '86%', y: '16%', s: 14, d: '13s' },
                { x: '66%', y: '10%', s: 5, d: '9s' },
                { x: '93%', y: '58%', s: 8, d: '11s' },
                { x: '-4%', y: '64%', s: 19, d: '16s' },
                { x: '61%', y: '86%', s: 4.5, d: '10s' },
                { x: '73%', y: '71%', s: 10, d: '14s' },
            ],
            sparkles: [
                { x: '58%', y: '13%', s: 3.2, delay: '0s' },
                { x: '84%', y: '30%', s: 2.2, delay: '1.4s' },
                { x: '68%', y: '79%', s: 3.6, delay: '0.7s' },
                { x: '95%', y: '46%', s: 1.8, delay: '2.2s' },
                { x: '24%', y: '88%', s: 2.6, delay: '1.1s' },
                { x: '42%', y: '94%', s: 1.6, delay: '2.8s' },
            ],
        }
    }
}
</script>

<style scoped>
.ms-decor {
    position: fixed;
    inset: 0;
    z-index: 0;
    overflow: hidden;
    pointer-events: none;
}

/* voile du lecteur plein écran : au-dessus du décor, sous le bandeau et le contenu.
   Sombre au centre pour la lecture, plus léger sur les bords pour laisser passer le décor. */
.ms-decor::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse 85% 80% at 45% 55%, rgba(0, 0, 0, 0.84) 35%, rgba(0, 0, 0, 0.72) 70%, rgba(0, 0, 0, 0.5) 100%);
    -webkit-backdrop-filter: blur(18px);
    backdrop-filter: blur(18px);
    opacity: 0;
    transition: opacity var(--ms-dur) var(--ms-ease);
}

.ms-decor--dimmed::after {
    opacity: 1;
}

/* ---------- halos ---------- */
.ms-decor__glow {
    position: absolute;
    border-radius: 50%;
    filter: blur(60px);
}

.ms-decor__glow--magenta {
    top: -18vmax;
    right: -12vmax;
    width: 48vmax;
    height: 48vmax;
    background: radial-gradient(circle, rgba(236, 0, 140, 0.5), transparent 65%);
}

.ms-decor__glow--orange {
    bottom: -24vmax;
    left: -16vmax;
    width: 56vmax;
    height: 56vmax;
    background: radial-gradient(circle, rgba(247, 148, 29, 0.38), transparent 65%);
}

.ms-decor__glow--violet {
    top: 38%;
    right: 6%;
    width: 30vmax;
    height: 30vmax;
    background: radial-gradient(circle, rgba(139, 47, 201, 0.3), transparent 65%);
}

/* ---------- rubans de lumière ---------- */
.ms-decor__ribbons {
    position: absolute;
    inset: -4%;
    width: 108%;
    height: 108%;
    animation: ms-decor-drift 40s ease-in-out infinite alternate;
    will-change: transform;
}

@keyframes ms-decor-drift {
    from { transform: translate3d(0, 0, 0) scale(1); }
    to { transform: translate3d(-2%, 1.5%, 0) scale(1.04); }
}

/* ---------- bulles brillantes ---------- */
.ms-decor__bubble {
    position: absolute;
    left: var(--x);
    top: var(--y);
    width: calc(var(--s) * 1vmin);
    aspect-ratio: 1;
    border-radius: 50%;
    background:
        radial-gradient(circle at 32% 26%, rgba(255, 255, 255, 0.95) 0 5%, rgba(255, 255, 255, 0.35) 6% 13%, transparent 14%),
        radial-gradient(circle at 68% 78%, rgba(255, 255, 255, 0.25) 0 6%, transparent 7%),
        radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.02) 52%, rgba(236, 0, 140, 0.22) 68%, rgba(247, 148, 29, 0.42) 86%, rgba(255, 255, 255, 0.7) 97%, transparent 100%);
    box-shadow:
        inset 0 0 calc(var(--s) * 0.18vmin) rgba(255, 255, 255, 0.18),
        0 0 calc(var(--s) * 0.35vmin) rgba(236, 0, 140, 0.28);
    animation: ms-decor-float var(--d) ease-in-out infinite alternate;
}

@keyframes ms-decor-float {
    from { transform: translate3d(0, 0, 0); }
    to { transform: translate3d(6px, -18px, 0); }
}

/* ---------- étincelles ---------- */
.ms-decor__sparkle {
    position: absolute;
    left: var(--x);
    top: var(--y);
    width: calc(var(--s) * 1vmin);
    height: calc(var(--s) * 1vmin);
    fill: #fff;
    filter: drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px var(--ms-magenta));
    animation: ms-decor-twinkle 3.6s ease-in-out infinite;
    animation-delay: var(--delay);
}

@keyframes ms-decor-twinkle {
    0%, 100% { opacity: 0.2; transform: scale(0.45) rotate(0deg); }
    50% { opacity: 1; transform: scale(1) rotate(45deg); }
}
</style>
