// Show the existing page loader, then navigate to the clicked report card's page.
document.querySelectorAll('.grid .card').forEach(function (card) {
    card.addEventListener('click', function (e) {
        e.preventDefault();
        var target = this.getAttribute('href');
        var loader = document.getElementById('pageLoader');
        if (loader) {
            loader.classList.remove('hidden');
            loader.setAttribute('aria-hidden', 'false');
        }
        setTimeout(function () {
            window.location.href = target;
        }, 600);
    });
});
