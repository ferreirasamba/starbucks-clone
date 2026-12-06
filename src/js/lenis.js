const lenisScroll = new Lenis({
    lerp: 0.1,
    wheelMultiplier: 2,
    smoothWheel: true,
    syncTouch: true,
    anchors: true
});

function update(time){

    lenisScroll.raf(time);
    window.requestAnimationFrame(update);

}

requestAnimationFrame(update);