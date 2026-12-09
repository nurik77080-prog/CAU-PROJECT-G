// AI assistance: OpenAI ChatGPT/Codex helped with implementation, debugging and explanations in this project. See README.md, Sources and assistance.
(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const fine = matchMedia('(pointer: fine)');
    const previous = new Map();
    let active;
    function enhance() {
        if (reduce.matches) {
            return;
        }
        for (const b of document.querySelectorAll('.metric b')) {
            const end = b.textContent;
            const n = parseFloat(end);
            const suffix = end.endsWith('%') ? '%' : '';
            const key = b.previousElementSibling?.textContent;
            if (!Number.isFinite(n)) {
                continue;
            }
            const prev = previous.get(key) ?? n * .8;
            previous.set(key, n);
            if (prev === n) {
                continue;
            }
            const t = performance.now();
            const fr = end.includes('.') ? 1 : 0;
            function draw(now) {
                if (!b.isConnected) {
                    return;
                }
                let k = Math.min(1, (now - t) / 400);
                b.textContent = k === 1 ? end : (prev + (n - prev) * (1 - (1 - k) ** 3)).toFixed(fr) + suffix;
                if (k < 1) {
                    requestAnimationFrame(draw);
                }
            }
            requestAnimationFrame(draw);
        }
    }
    new MutationObserver(enhance).observe(document.querySelector('main'), { childList: true });
    document.addEventListener('pointermove', e => {
        if (reduce.matches || !fine.matches) {
            return;
        }
        const hero = e.target.closest('.hero');
        if (active && active !== hero) {
            active.style.removeProperty('--dx');
            active.style.removeProperty('--dy');
            active = null;
        }
        if (!hero) {
            return;
        }
        active = hero;
        const b = hero.getBoundingClientRect();
        hero.style.setProperty('--dx', ((e.clientX - b.left) / b.width - .5) * 8 + 'px');
        hero.style.setProperty('--dy', ((e.clientY - b.top) / b.height - .5) * 5 + 'px');
    });
})();
