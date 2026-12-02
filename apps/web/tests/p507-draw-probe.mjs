export function installP507DrawProbe(page) {
    return page.addInitScript(() => {
        const draws = new WeakMap();
        const events = [];
        for (const method of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
            const original = WebGL2RenderingContext.prototype[method];
            WebGL2RenderingContext.prototype[method] = function (...args) {
                draws.set(this.canvas, (draws.get(this.canvas) ?? 0) + 1);
                return original.apply(this, args);
            };
        }
        for (const type of ["pointerdown", "pointerup", "click"]) document.addEventListener(type, event => {
            const canvas = document.querySelector("canvas");
            if (canvas && events.length < 75) events.push({
                type, target: event.target.tagName, x: event.clientX, y: event.clientY, draws: draws.get(canvas) ?? 0,
            });
        }, true);
        window.p507DrawProbe = {
            hasDrawn: () => (draws.get(document.querySelector("canvas")) ?? 0) > 0,
            events: () => events.slice(),
        };
    });
}
