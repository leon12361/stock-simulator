const openingScreen = document.getElementById('opening-screen');
const closeOpening = document.getElementById('close-opening');

closeOpening.addEventListener('click', () => openingScreen.close());
openingScreen.showModal();
closeOpening.focus();

const liquidationScreen = document.getElementById('liquidation-screen');
const closeLiquidation = document.getElementById('close-liquidation');
closeLiquidation.addEventListener('click', () => liquidationScreen.close());
globalThis.liquidationPopup = {
  show() {
    if (!liquidationScreen.open) liquidationScreen.showModal();
    closeLiquidation.focus();
  },
};
