import { proxy } from 'valtio';

const state = proxy({
  intro: true,
  color: '#EFBD48',
  isLogoTexture: true,
  isFullTexture: false,
  editmode: false,
  logoDecal: '/threejs.png',
  fullDecal: '/threejs.png',
  logoPosition: [0, 0.04, 0.15] as [number, number, number],
  logoScale: 0.15,
});

export default state;