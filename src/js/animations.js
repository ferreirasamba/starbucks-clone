const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!reducedMotion) {

    gsap.from('.home-title', {
        opacity: 0,
        y: -250,
        duration: 1
    });

    gsap.from('.home-image', {
        opacity: 0,
        scale: 0.8,
        duration: 1
    });

    gsap.from('.home-description', {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 0.5
    });

    gsap.from('.home-actions .btn', {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.2,
        delay: 0.8
    });

    gsap.to('.home-image', {
        y: 15,
        duration: 2,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true
    });

    gsap.utils.toArray('.title').forEach((title) => {

        gsap.from(title, {
            opacity: 0,
            y: 40,
            duration: 0.8,
            scrollTrigger: {
                trigger: title,
                start: 'top 85%'
            }
        });

    });

    gsap.from('.trending-card', {
        opacity: 0,
        y: 60,
        duration: 0.8,
        stagger: 0.2,
        scrollTrigger: {
            trigger: '.trending-cards',
            start: 'top 80%'
        }
    });

    gsap.from('.about-image', {
        opacity: 0,
        scale: 0.85,
        duration: 1,
        scrollTrigger: {
            trigger: '.about-content',
            start: 'top 75%'
        }
    });

    gsap.from('.about-info', {
        opacity: 0,
        y: 50,
        duration: 0.8,
        stagger: 0.25,
        scrollTrigger: {
            trigger: '.about-content',
            start: 'top 75%'
        }
    });

    gsap.utils.toArray('.product-card').forEach((card) => {

        gsap.from(card, {
            opacity: 0,
            y: 80,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
                trigger: card,
                start: 'top 90%'
            }
        });

    });

    window.addEventListener('load', () => ScrollTrigger.refresh());

}
