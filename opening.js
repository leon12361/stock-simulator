const openingScreen = document.getElementById('opening-screen');
const closeOpening = document.getElementById('close-opening');

closeOpening.addEventListener('click', () => openingScreen.close());
let openingSeen = false;
try { openingSeen = sessionStorage.getItem('vector-opening-seen') === '1'; } catch (_) {}
if (!openingSeen) {
  openingScreen.showModal();
  closeOpening.focus();
  try { sessionStorage.setItem('vector-opening-seen', '1'); } catch (_) {}
}

const liquidationScreen = document.getElementById('liquidation-screen');
const closeLiquidation = document.getElementById('close-liquidation');
closeLiquidation.addEventListener('click', () => liquidationScreen.close());
globalThis.liquidationPopup = {
  show() {
    if (!liquidationScreen.open) liquidationScreen.showModal();
    closeLiquidation.focus();
  },
};
