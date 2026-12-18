import { AdGuardCard } from '@cards/card';
import { AdGuardCardEditor } from '@cards/editor';
import { getEntitySuggestion } from '@delegates/utils/entity-suggestion';
import { customCards } from '@homeassistant-extras/hass/data/lovelace_custom_cards';
import { version } from '../package.json';

// Register the custom elements with the browser
customElements.define('adguard-compact-card', AdGuardCard);
customElements.define('adguard-compact-card-editor', AdGuardCardEditor);

// Register the cards with Home Assistant's custom card registry
customCards?.push({
  // Unique identifier for the card type
  type: 'adguard-compact-card',

  // Display name in the UI
  name: 'AdGuard Compact Card',

  // Card description for the UI
  description: 'Compact card to monitor and control AdGuard Home.',

  // Show a preview of the card in the UI
  preview: true,

  // URL for the card's documentation
  documentationURL: 'https://github.com/PetziAt/adguard-compact-card',

  // Suggest this card when picking an AdGuard entity (HA 2026.6+)
  getEntitySuggestion,
});

console.info(`%c🛡 adguard-compact-card - ${version}`, 'color: #68BC71;');
