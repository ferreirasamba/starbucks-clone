gsap.registerPlugin(ScrollTrigger);

const lenisScroll = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 2,
    smoothWheel: true,
    syncTouch: true,
    anchors: true
});

lenisScroll.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {

    lenisScroll.raf(time * 1000);

});

gsap.ticker.lagSmoothing(0);
