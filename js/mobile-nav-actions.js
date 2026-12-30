(function () {
  // Header nodes are replaced by PJAX; bind only once to the persistent document.
  document.addEventListener('click', function (event) {
    if (event.target.closest('.pardo-home .pardo-theme')) window.switchNightMode();
    else if (event.target.closest('.pardo-home .pardo-random')) window.randomPost();
  });
})();
