/**
 * Animación sincronizada de Papá Noel 3D sobre el banner salmón:
 * 1. Avanza de izquierda a derecha con los renos galopando (frames 0..7).
 * 2. Se detiene frente al logo de madera, se levanta y lo limpia con el paño celeste (frames 8..14).
 * 3. Se sienta nuevamente (frame 15) y continúa galopando hacia la derecha.
 */
(function initSantaBannerAnimation() {
    "use strict";

    const SPRITE_SRC = "img/santa_sleigh_3d_sprite.webp";
    const GALLOP_FRAME_MS = 90;
    const WIPE_FRAME_MS = 115;
    const REST_BETWEEN_PASSES_MS = 4000;
    const INITIAL_DELAY_MS = 400;

    // Secuencia de limpieza en índices 0..15 de la grilla 4x4:
    // 8=detenido sentado, 9=de pie, 10=sube paño, 11..14=limpia, 15=sentado listo
    const WIPE_STEPS = [
        { frame: 8, ms: 180, cleaning: false },
        { frame: 9, ms: 140, cleaning: false },
        { frame: 10, ms: 130, cleaning: false },
        { frame: 11, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 12, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 13, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 14, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 13, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 12, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 11, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 12, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 13, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 14, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 13, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 12, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 11, ms: WIPE_FRAME_MS, cleaning: true },
        { frame: 10, ms: 130, cleaning: false },
        { frame: 9, ms: 140, cleaning: false },
        { frame: 15, ms: 220, cleaning: false }
    ];

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function setSpriteFrame(el, frameIndex) {
        const col = frameIndex % 4;
        const row = Math.floor(frameIndex / 4);
        const xPct = (col * 100) / 3;
        const yPct = (row * 100) / 3;
        el.style.backgroundPosition = `${xPct.toFixed(4)}% ${yPct.toFixed(4)}%`;
    }

    function start() {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const stage = document.getElementById("heroSantaStage");
        const logo = document.getElementById("heroLogoImg");
        const banner = document.getElementById("heroSalmonBanner");
        const runner = document.getElementById("santaSleighRunner");

        if (!stage || !logo || !banner || !runner) return;

        let rafId = null;
        let restartTimer = null;
        let currentFrame = -1;

        function measureLayout() {
            const stageRect = stage.getBoundingClientRect();
            const logoRect = logo.getBoundingClientRect();
            const bannerRect = banner.getBoundingClientRect();

            const spriteW = runner.offsetWidth || 272;
            const spriteH = runner.offsetHeight || 170;

            const startX = -spriteW - 24;
            // El paño celeste está centrado cerca del 45.3% del ancho del sprite espejado
            const logoCenterX = (logoRect.left - stageRect.left) + logoRect.width * 0.5;
            const stopX = logoCenterX - spriteW * 0.453;
            const endX = stageRect.width + 24;

            // Los patines del trineo (al ~88% de alto del sprite) se apoyan sobre el borde superior del banner salmón
            const bannerTopInStage = bannerRect.top - stageRect.top;
            const posY = Math.max(4, bannerTopInStage - spriteH * 0.88);

            return { startX, stopX, endX, posY };
        }

        function setCleaningVisual(active) {
            if (active) {
                runner.classList.add("is-wiping");
                logo.classList.add("is-cleaning");
            } else {
                runner.classList.remove("is-wiping");
                logo.classList.remove("is-cleaning");
            }
        }

        function applyFrame(frameIndex) {
            if (frameIndex !== currentFrame) {
                currentFrame = frameIndex;
                setSpriteFrame(runner, frameIndex);
            }
        }

        function runCycle() {
            if (document.hidden) {
                restartTimer = setTimeout(runCycle, 1000);
                return;
            }

            let layout = measureLayout();
            const enterDist = Math.max(120, layout.stopX - layout.startX);
            const exitDist = Math.max(120, layout.endX - layout.stopX);
            const enterDuration = clamp((enterDist / 260) * 1000, 1700, 3200);
            const exitDuration = clamp((exitDist / 290) * 1000, 1600, 3000);

            let phase = "enter";
            let phaseStart = performance.now();
            let wipeStepIdx = 0;
            let wipeStepStart = 0;

            setCleaningVisual(false);
            applyFrame(0);
            runner.style.transform = `translate3d(${layout.startX.toFixed(1)}px, ${layout.posY.toFixed(1)}px, 0)`;
            runner.classList.add("is-visible");

            function tick(now) {
                if (document.hidden) {
                    runner.classList.remove("is-visible");
                    setCleaningVisual(false);
                    restartTimer = setTimeout(runCycle, 1000);
                    return;
                }

                layout = measureLayout();

                if (phase === "enter") {
                    const elapsed = now - phaseStart;
                    const t = clamp(elapsed / enterDuration, 0, 1);
                    const eased = 1 - Math.pow(1 - t, 2.4);
                    const x = layout.startX + (layout.stopX - layout.startX) * eased;

                    const gallopIdx = Math.floor(elapsed / GALLOP_FRAME_MS) % 8;
                    applyFrame(gallopIdx);
                    runner.style.transform = `translate3d(${x.toFixed(1)}px, ${layout.posY.toFixed(1)}px, 0)`;

                    if (t >= 1) {
                        phase = "wipe";
                        wipeStepIdx = 0;
                        wipeStepStart = now;
                        const step = WIPE_STEPS[0];
                        applyFrame(step.frame);
                        setCleaningVisual(step.cleaning);
                    }
                } else if (phase === "wipe") {
                    runner.style.transform = `translate3d(${layout.stopX.toFixed(1)}px, ${layout.posY.toFixed(1)}px, 0)`;
                    const step = WIPE_STEPS[wipeStepIdx];
                    if (now - wipeStepStart >= step.ms) {
                        wipeStepIdx += 1;
                        if (wipeStepIdx >= WIPE_STEPS.length) {
                            phase = "exit";
                            phaseStart = now;
                            setCleaningVisual(false);
                            applyFrame(0);
                        } else {
                            wipeStepStart = now;
                            const nextStep = WIPE_STEPS[wipeStepIdx];
                            applyFrame(nextStep.frame);
                            setCleaningVisual(nextStep.cleaning);
                        }
                    }
                } else if (phase === "exit") {
                    const elapsed = now - phaseStart;
                    const t = clamp(elapsed / exitDuration, 0, 1);
                    const eased = t * t;
                    const x = layout.stopX + (layout.endX - layout.stopX) * eased;

                    const gallopIdx = Math.floor(elapsed / GALLOP_FRAME_MS) % 8;
                    applyFrame(gallopIdx);
                    runner.style.transform = `translate3d(${x.toFixed(1)}px, ${layout.posY.toFixed(1)}px, 0)`;

                    if (t >= 1) {
                        runner.classList.remove("is-visible");
                        setCleaningVisual(false);
                        rafId = null;
                        restartTimer = setTimeout(runCycle, REST_BETWEEN_PASSES_MS);
                        return;
                    }
                }

                rafId = requestAnimationFrame(tick);
            }

            rafId = requestAnimationFrame(tick);
        }

        // Precargar el sprite sheet antes de iniciar el primer recorrido.
        // Si falla la precarga (red/caché) o tarda mucho, iniciamos igual para no quedar colgado.
        const preload = new Image();
        let started = false;
        function beginCycle() {
            if (started) return;
            started = true;
            restartTimer = setTimeout(runCycle, INITIAL_DELAY_MS);
        }
        preload.onload = beginCycle;
        preload.onerror = () => {
            console.warn("[santa-banner] No se pudo precargar el sprite:", SPRITE_SRC);
            beginCycle();
        };
        preload.src = SPRITE_SRC;
        // Fallback: si onload/onerror no disparan (casos raros de caché/webview), arrancar igual.
        setTimeout(() => {
            if (!started && !preload.complete) {
                beginCycle();
            }
        }, 2500);

        window.addEventListener("beforeunload", () => {
            if (rafId) cancelAnimationFrame(rafId);
            if (restartTimer) clearTimeout(restartTimer);
        });
    }

    function initHeroSnow() {
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return;
        }

        const layer = document.getElementById("heroSnowLayer");
        if (!layer) return;

        const SNOWFLAKE_SVG =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round">' +
            '<circle cx="12" cy="12" r="2.1" fill="currentColor" stroke="none"/>' +
            '<line x1="12" y1="2" x2="12" y2="22"/>' +
            '<line x1="3.34" y1="7" x2="20.66" y2="17"/>' +
            '<line x1="20.66" y1="7" x2="3.34" y2="17"/>' +
            '<path d="M9.5 4.5 L12 7 L14.5 4.5 M9.5 19.5 L12 17 L14.5 19.5"/>' +
            '<path d="M4.8 10.2 L7.8 9.6 L7.2 6.6 M19.2 13.8 L16.2 14.4 L16.8 17.4"/>' +
            '<path d="M7.2 17.4 L7.8 14.4 L4.8 13.8 M16.8 6.6 L16.2 9.6 L19.2 10.2"/>' +
            "</svg>";

        let lastMobile = null;

        function updateFallDistance() {
            const h = layer.offsetHeight || 360;
            layer.style.setProperty("--hero-fall-dist", `${h + 24}px`);
        }

        function buildFlakes() {
            const isMobile = window.innerWidth <= 640;
            if (isMobile === lastMobile) {
                updateFallDistance();
                return;
            }
            lastMobile = isMobile;
            layer.innerHTML = "";
            updateFallDistance();

            // Pocos copos bien distribuidos a lo ancho, proporcionados al tamaño de Papá Noel
            const count = isMobile ? 13 : 22;
            const minSize = isMobile ? 9 : 12;
            const maxSize = isMobile ? 15 : 20;

            for (let i = 0; i < count; i++) {
                const flake = document.createElement("span");
                flake.className = "hero-snowflake";
                flake.innerHTML = SNOWFLAKE_SVG;

                const slotWidth = 100 / count;
                const leftPct = slotWidth * i + slotWidth * (0.2 + Math.random() * 0.6);
                const size = minSize + Math.random() * (maxSize - minSize);
                const dur = 7.5 + Math.random() * 5.5;
                const delay = -(Math.random() * dur);
                const sway = (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 14);
                const rot = (Math.random() < 0.5 ? -1 : 1) * (100 + Math.random() * 110);
                const opacity = 0.78 + Math.random() * 0.2;

                flake.style.left = `${leftPct.toFixed(2)}%`;
                flake.style.setProperty("--flake-size", `${size.toFixed(1)}px`);
                flake.style.setProperty("--flake-dur", `${dur.toFixed(2)}s`);
                flake.style.setProperty("--flake-delay", `${delay.toFixed(2)}s`);
                flake.style.setProperty("--flake-sway", `${sway.toFixed(1)}px`);
                flake.style.setProperty("--flake-rot", `${rot.toFixed(0)}deg`);
                flake.style.setProperty("--flake-opacity", opacity.toFixed(2));

                layer.appendChild(flake);
            }
        }

        buildFlakes();
        window.addEventListener("resize", buildFlakes, { passive: true });
    }

    function boot() {
        initHeroSnow();
        start();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
