const mobileBtn = document.querySelector('.btn-mobile');
const navLinks = document.getElementById('nav-links');
const icon = document.querySelector('.btn-mobile i');

function toggleMenu(open) {

    navLinks.classList.toggle('show', open);
    icon.classList.toggle('fa-times', open);
    icon.classList.toggle('fa-bars', !open);
    mobileBtn.setAttribute('aria-expanded', open);

}

mobileBtn.addEventListener('click', () => {

    toggleMenu(!navLinks.classList.contains('show'));

});

navLinks.addEventListener('click', (event) => {

    if (event.target.closest('a')) toggleMenu(false);

});
