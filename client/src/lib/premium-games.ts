// Simple premium-inspired games (local, no external block) - fallback while full scraped list is being vetted
export interface PremiumGame {
  id: string;
  title: string;
  thumb: string;
  url: string;
  source: 'numuki' | 'cartoongames';
}

export const PREMIUM_GAMES: PremiumGame[] = [
  { id: 'p1', title: 'Mushroom Hunting', thumb: '/icons/finn.png', url: 'https://cartoongames.io/game/adventure-time-mushroom-hunting', source: 'cartoongames' },
  { id: 'p2', title: 'Beemo Blitz', thumb: '/icons/bmo.png', url: 'https://cartoongames.io/game/adventure-time-beemo-blitz', source: 'cartoongames' },
  { id: 'p3', title: 'Lemon Break', thumb: '/icons/lemongrab.png', url: 'https://cartoongames.io/game/adventure-time-lemon-break', source: 'cartoongames' },
  { id: 'p4', title: 'Candy Scramble', thumb: '/icons/princess_bubblegum.png', url: 'https://cartoongames.io/game/adventure-time-candy-scramble', source: 'cartoongames' },
];
