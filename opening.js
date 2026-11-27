const openingScreen = document.getElementById('opening-screen');
const closeOpening = document.getElementById('close-opening');

closeOpening.addEventListener('click', () => openingScreen.close());
openingScreen.showModal();
closeOpening.focus();
