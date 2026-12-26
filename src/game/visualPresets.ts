export interface ShaderPresetDef {
  id: string;
  name: string;
  group: 'Cinematic' | 'Vibrant' | 'Atmosphere' | 'Stylized';
  swatch: [string, string];
  exposure: number;
  sunTint: string;
  sunMult: number;
  hemiMult: number;
  fogTint?: string;
  fogTintMix?: number;
  fogFarMult?: number;
  wetBoost: number;
  cssFilter: string;
}

export interface TexturePackDef {
  id: string;
  name: string;
  style: 'HD' | 'Classic' | 'Themed' | 'Art';
  swatch: [string, string];
  saturation: number; // 0..2
  contrast: number; // 0.5..1.8
  brightness: number; // 0.5..1.6
  warmth: number; // -1..1 (red/blue balance)
  greenShift: number; // -1..1
  grain: number; // 0..28 micro pixel noise
  bevel: number; // 0..1 edge highlight/shadow
  posterize: number; // 0 = off, else step count e.g. 6..12
  smoothFilter: boolean;
  roughnessBias: number; // -0.35..0.25
  tintHex?: string;
  tintStrength?: number;
}

export const SHADER_PRESETS: ShaderPresetDef[] = [
  { id: 'default', name: 'Default Classic', group: 'Cinematic', swatch: ['#68B5F0', '#5F9E46'], exposure: 1.15, sunTint: '#fff1cf', sunMult: 1.0, hemiMult: 1.0, wetBoost: 0, cssFilter: 'none' },
  { id: 'bsl_golden', name: 'BSL Golden', group: 'Cinematic', swatch: ['#F5B041', '#4F7A42'], exposure: 1.24, sunTint: '#ffd394', sunMult: 1.18, hemiMult: 1.05, fogTint: '#f7cfa0', fogTintMix: 0.22, wetBoost: 0.12, cssFilter: 'saturate(1.16) contrast(1.06)' },
  { id: 'complementary', name: 'Complementary Warm', group: 'Cinematic', swatch: ['#7FC8F8', '#E59F52'], exposure: 1.2, sunTint: '#ffe3ad', sunMult: 1.14, hemiMult: 1.04, fogTint: '#cfe6fa', fogTintMix: 0.15, wetBoost: 0.15, cssFilter: 'saturate(1.22) contrast(1.08) brightness(1.02)' },
  { id: 'seus_renewed', name: 'SEUS Renewed', group: 'Cinematic', swatch: ['#8ECAE6', '#219EBC'], exposure: 1.28, sunTint: '#fff0d6', sunMult: 1.24, hemiMult: 1.02, fogTint: '#d8eefa', fogTintMix: 0.2, wetBoost: 0.22, cssFilter: 'contrast(1.1) saturate(1.12)' },
  { id: 'sildurs_vibrant', name: 'Sildurs Vibrant', group: 'Vibrant', swatch: ['#48CAE4', '#70E000'], exposure: 1.22, sunTint: '#ffe9b8', sunMult: 1.2, hemiMult: 1.06, wetBoost: 0.18, cssFilter: 'saturate(1.38) contrast(1.07)' },
  { id: 'tea_soft', name: 'Tea Soft', group: 'Atmosphere', swatch: ['#B8D8D8', '#7A9E9F'], exposure: 1.14, sunTint: '#fff5e4', sunMult: 0.94, hemiMult: 1.12, fogTint: '#dcebe8', fogTintMix: 0.28, wetBoost: 0.08, cssFilter: 'contrast(0.95) saturate(0.92)' },
  { id: 'makeup_ultra', name: 'MakeUp Ultra', group: 'Cinematic', swatch: ['#5AA9E6', '#FFE45E'], exposure: 1.18, sunTint: '#ffefd0', sunMult: 1.08, hemiMult: 1.04, wetBoost: 0.1, cssFilter: 'contrast(1.09) saturate(1.14)' },
  { id: 'bliss_moody', name: 'Bliss Moody', group: 'Atmosphere', swatch: ['#4A5759', '#B0C4B1'], exposure: 1.04, sunTint: '#e3d5ca', sunMult: 0.88, hemiMult: 0.94, fogTint: '#9fb1ad', fogTintMix: 0.35, fogFarMult: 0.82, wetBoost: 0.25, cssFilter: 'contrast(1.08) saturate(0.82)' },
  { id: 'solas_dawn', name: 'Solas Dawn', group: 'Cinematic', swatch: ['#F4A261', '#E76F51'], exposure: 1.2, sunTint: '#ffb98c', sunMult: 1.16, hemiMult: 0.98, fogTint: '#f5c2a4', fogTintMix: 0.26, wetBoost: 0.1, cssFilter: 'saturate(1.18) sepia(0.1)' },
  { id: 'photon_crisp', name: 'Photon Crisp', group: 'Cinematic', swatch: ['#90E0EF', '#0077B6'], exposure: 1.22, sunTint: '#f0f8ff', sunMult: 1.12, hemiMult: 1.08, fogTint: '#d6effc', fogTintMix: 0.18, wetBoost: 0.2, cssFilter: 'contrast(1.12) saturate(1.08)' },
  { id: 'nostalgia_retro', name: 'Nostalgia Retro', group: 'Stylized', swatch: ['#DDB892', '#7F5539'], exposure: 1.16, sunTint: '#ffdaa6', sunMult: 1.05, hemiMult: 0.98, fogTint: '#e8d2b7', fogTintMix: 0.24, wetBoost: 0.05, cssFilter: 'sepia(0.22) contrast(1.06) saturate(0.95)' },
  { id: 'rethinking_voxels', name: 'Rethinking Voxels', group: 'Cinematic', swatch: ['#72EFDD', '#5E60CE'], exposure: 1.18, sunTint: '#fff2e6', sunMult: 1.16, hemiMult: 0.96, wetBoost: 0.22, cssFilter: 'contrast(1.14) saturate(1.18)' },
  { id: 'super_duper', name: 'Super Duper', group: 'Vibrant', swatch: ['#FFD166', '#06D6A0'], exposure: 1.24, sunTint: '#fff6cc', sunMult: 1.15, hemiMult: 1.12, wetBoost: 0.14, cssFilter: 'saturate(1.32) brightness(1.04) contrast(1.05)' },
  { id: 'arcane_violet', name: 'Arcane Violet', group: 'Stylized', swatch: ['#9D4EDD', '#3C096C'], exposure: 1.08, sunTint: '#e0aaff', sunMult: 0.98, hemiMult: 1.0, fogTint: '#7b2cbf', fogTintMix: 0.32, wetBoost: 0.18, cssFilter: 'hue-rotate(-14deg) saturate(1.28) contrast(1.1)' },
  { id: 'crimson_moon', name: 'Crimson Bloodmoon', group: 'Atmosphere', swatch: ['#D62828', '#540B0E'], exposure: 1.02, sunTint: '#ff758f', sunMult: 1.08, hemiMult: 0.85, fogTint: '#8a1c22', fogTintMix: 0.4, fogFarMult: 0.78, wetBoost: 0.2, cssFilter: 'saturate(1.28) contrast(1.15)' },
  { id: 'emerald_forest', name: 'Emerald Forest', group: 'Vibrant', swatch: ['#52B788', '#1B4332'], exposure: 1.14, sunTint: '#d8f3dc', sunMult: 1.04, hemiMult: 1.06, fogTint: '#74c69d', fogTintMix: 0.26, wetBoost: 0.16, cssFilter: 'saturate(1.24) contrast(1.06)' },
  { id: 'arctic_frost', name: 'Arctic Frost', group: 'Atmosphere', swatch: ['#CAF0F8', '#48CAE4'], exposure: 1.26, sunTint: '#e8f7ff', sunMult: 1.08, hemiMult: 1.18, fogTint: '#dcf4fc', fogTintMix: 0.34, wetBoost: 0.25, cssFilter: 'saturate(0.86) brightness(1.05) contrast(1.04)' },
  { id: 'desert_mirage', name: 'Desert Mirage', group: 'Atmosphere', swatch: ['#F6BD60', '#E09F3E'], exposure: 1.24, sunTint: '#ffd996', sunMult: 1.22, hemiMult: 1.02, fogTint: '#f2d3a0', fogTintMix: 0.32, wetBoost: 0.0, cssFilter: 'sepia(0.18) saturate(1.18) contrast(1.05)' },
  { id: 'cyberpunk_neon', name: 'Cyberpunk Neon', group: 'Stylized', swatch: ['#FF007F', '#00F5D4'], exposure: 1.12, sunTint: '#ff66c4', sunMult: 1.1, hemiMult: 0.96, fogTint: '#2b1b4a', fogTintMix: 0.38, wetBoost: 0.35, cssFilter: 'saturate(1.55) contrast(1.22)' },
  { id: 'noir_mono', name: 'Noir Monochrome', group: 'Stylized', swatch: ['#E5E5E5', '#212529'], exposure: 1.12, sunTint: '#ffffff', sunMult: 1.08, hemiMult: 0.92, wetBoost: 0.2, cssFilter: 'grayscale(1) contrast(1.28)' },
  { id: 'sepia_vintage', name: 'Sepia Vintage', group: 'Stylized', swatch: ['#D4A373', '#6C584C'], exposure: 1.1, sunTint: '#f5d5b0', sunMult: 0.98, hemiMult: 0.96, fogTint: '#d8be9e', fogTintMix: 0.3, wetBoost: 0.05, cssFilter: 'sepia(0.68) contrast(1.08)' },
  { id: 'pastel_dream', name: 'Pastel Dream', group: 'Vibrant', swatch: ['#FFCAD4', '#BDE0FE'], exposure: 1.28, sunTint: '#fff0f3', sunMult: 0.95, hemiMult: 1.18, fogTint: '#f7e1ec', fogTintMix: 0.3, wetBoost: 0.06, cssFilter: 'saturate(1.08) brightness(1.06) contrast(0.92)' },
  { id: 'twilight_indigo', name: 'Twilight Indigo', group: 'Atmosphere', swatch: ['#3A506B', '#1C2541'], exposure: 1.02, sunTint: '#9fb4ff', sunMult: 0.86, hemiMult: 0.96, fogTint: '#3f507a', fogTintMix: 0.38, wetBoost: 0.2, cssFilter: 'contrast(1.1) saturate(1.06)' },
  { id: 'volumetric_ember', name: 'Volumetric Ember', group: 'Atmosphere', swatch: ['#FF6D00', '#6A040F'], exposure: 1.1, sunTint: '#ff9e44', sunMult: 1.22, hemiMult: 0.9, fogTint: '#b85224', fogTintMix: 0.3, fogFarMult: 0.85, wetBoost: 0.1, cssFilter: 'saturate(1.32) contrast(1.14)' },
  { id: 'oceanic_mist', name: 'Oceanic Mist', group: 'Atmosphere', swatch: ['#00B4D8', '#023E8A'], exposure: 1.14, sunTint: '#caf0f8', sunMult: 0.98, hemiMult: 1.08, fogTint: '#7dc9e0', fogTintMix: 0.32, wetBoost: 0.3, cssFilter: 'saturate(1.15) contrast(1.04)' },
  { id: 'autumn_amber', name: 'Autumn Amber', group: 'Vibrant', swatch: ['#E76F51', '#E9C46A'], exposure: 1.2, sunTint: '#ffd08a', sunMult: 1.14, hemiMult: 1.02, fogTint: '#e8c49a', fogTintMix: 0.22, wetBoost: 0.12, cssFilter: 'sepia(0.14) saturate(1.3) contrast(1.06)' },
  { id: 'cherry_blossom', name: 'Cherry Blossom', group: 'Vibrant', swatch: ['#FFB5C2', '#F7A8B8'], exposure: 1.22, sunTint: '#ffe3ea', sunMult: 1.06, hemiMult: 1.12, fogTint: '#fad2de', fogTintMix: 0.24, wetBoost: 0.1, cssFilter: 'saturate(1.2) brightness(1.03)' },
  { id: 'high_contrast_pro', name: 'High Contrast Pro', group: 'Cinematic', swatch: ['#FFFFFF', '#111827'], exposure: 1.16, sunTint: '#ffffff', sunMult: 1.22, hemiMult: 0.92, wetBoost: 0.16, cssFilter: 'contrast(1.3) saturate(1.18)' },
  { id: 'cinema_35mm', name: 'Cinema 35mm', group: 'Cinematic', swatch: ['#3D5A80', '#EE6C4D'], exposure: 1.14, sunTint: '#ffd9c2', sunMult: 1.1, hemiMult: 0.98, fogTint: '#98c1d9', fogTintMix: 0.18, wetBoost: 0.14, cssFilter: 'contrast(1.14) saturate(1.08) sepia(0.08)' },
  { id: 'night_vision', name: 'Night Vision', group: 'Stylized', swatch: ['#80FF72', '#0A3D0A'], exposure: 1.38, sunTint: '#9eff99', sunMult: 1.15, hemiMult: 1.5, fogTint: '#1d5e24', fogTintMix: 0.35, wetBoost: 0.15, cssFilter: 'sepia(0.55) hue-rotate(68deg) saturate(1.9) contrast(1.16)' },
];

export const TEXTURE_PACKS: TexturePackDef[] = [
  { id: 'classic_hd', name: 'Classic HD', style: 'HD', swatch: ['#68A347', '#8B684C'], saturation: 1.0, contrast: 1.0, brightness: 1.0, warmth: 0, greenShift: 0, grain: 0, bevel: 0, posterize: 0, smoothFilter: false, roughnessBias: 0 },
  { id: 'faithful_32', name: 'Faithful 32x', style: 'HD', swatch: ['#5CA844', '#7C5D43'], saturation: 1.08, contrast: 1.12, brightness: 1.02, warmth: 0.04, greenShift: 0.02, grain: 6, bevel: 0.25, posterize: 0, smoothFilter: false, roughnessBias: -0.06 },
  { id: 'bare_bones', name: 'Bare Bones', style: 'Classic', swatch: ['#79C043', '#9E7B56'], saturation: 1.16, contrast: 1.04, brightness: 1.06, warmth: 0.02, greenShift: 0, grain: 0, bevel: 0, posterize: 5, smoothFilter: false, roughnessBias: 0.06 },
  { id: 'purebdcraft', name: 'PureBDCraft', style: 'Art', swatch: ['#5FB832', '#B57B45'], saturation: 1.32, contrast: 1.18, brightness: 1.04, warmth: 0.08, greenShift: 0, grain: 0, bevel: 0.32, posterize: 6, smoothFilter: true, roughnessBias: -0.08 },
  { id: 'dokucraft_dark', name: 'Dokucraft Dark', style: 'Themed', swatch: ['#3F5E36', '#4B4440'], saturation: 0.78, contrast: 1.24, brightness: 0.86, warmth: -0.06, greenShift: 0, grain: 14, bevel: 0.28, posterize: 0, smoothFilter: false, roughnessBias: 0.04 },
  { id: 'dokucraft_light', name: 'Dokucraft Light', style: 'Themed', swatch: ['#8AB661', '#C8A878'], saturation: 0.96, contrast: 1.06, brightness: 1.1, warmth: 0.14, greenShift: 0, grain: 8, bevel: 0.2, posterize: 0, smoothFilter: false, roughnessBias: -0.04 },
  { id: 'mizunos', name: "Mizuno's Craft", style: 'Themed', swatch: ['#6E9659', '#9B8064'], saturation: 0.88, contrast: 1.08, brightness: 1.02, warmth: 0.12, greenShift: 0.04, grain: 10, bevel: 0.18, posterize: 0, smoothFilter: false, roughnessBias: 0.05 },
  { id: 'patrix_real', name: 'Patrix Realistic', style: 'HD', swatch: ['#4F8038', '#6B5542'], saturation: 0.94, contrast: 1.22, brightness: 0.95, warmth: 0.06, greenShift: 0, grain: 22, bevel: 0.38, posterize: 0, smoothFilter: false, roughnessBias: -0.14 },
  { id: 'john_smith', name: 'John Smith Legacy', style: 'Themed', swatch: ['#566E3E', '#6E5A49'], saturation: 0.76, contrast: 1.2, brightness: 0.9, warmth: 0.1, greenShift: -0.04, grain: 18, bevel: 0.26, posterize: 0, smoothFilter: false, roughnessBias: 0.08 },
  { id: 'stay_true', name: 'Stay True', style: 'Classic', swatch: ['#6AA84F', '#8F6F4E'], saturation: 1.14, contrast: 1.05, brightness: 1.02, warmth: 0.05, greenShift: 0.04, grain: 4, bevel: 0.12, posterize: 0, smoothFilter: false, roughnessBias: -0.02 },
  { id: 'sphax_comic', name: 'Sphax Comic', style: 'Art', swatch: ['#7BD640', '#D49A52'], saturation: 1.4, contrast: 1.22, brightness: 1.05, warmth: 0.1, greenShift: 0, grain: 0, bevel: 0.36, posterize: 7, smoothFilter: false, roughnessBias: -0.1 },
  { id: 'plastic_craft', name: 'Plastic Craft', style: 'Classic', swatch: ['#4CC947', '#C28A5B'], saturation: 1.22, contrast: 1.08, brightness: 1.08, warmth: 0, greenShift: 0, grain: 0, bevel: 0.14, posterize: 4, smoothFilter: true, roughnessBias: -0.26 },
  { id: 'candy_land', name: 'Candy Land', style: 'Themed', swatch: ['#FF8FAB', '#A2D2FF'], saturation: 1.38, contrast: 0.96, brightness: 1.16, warmth: 0.16, greenShift: 0, grain: 0, bevel: 0.1, posterize: 7, smoothFilter: true, roughnessBias: -0.18, tintHex: '#ffb5d8', tintStrength: 0.18 },
  { id: 'cyberpunk_pack', name: 'Cyberpunk Pack', style: 'Themed', swatch: ['#FF007F', '#00E5FF'], saturation: 1.42, contrast: 1.26, brightness: 0.9, warmth: -0.22, greenShift: 0.1, grain: 8, bevel: 0.3, posterize: 0, smoothFilter: false, roughnessBias: -0.22, tintHex: '#3a0ca3', tintStrength: 0.18 },
  { id: 'retro_16bit', name: 'Retro 16-Bit', style: 'Classic', swatch: ['#55A630', '#BC6C25'], saturation: 1.18, contrast: 1.15, brightness: 1.0, warmth: 0.08, greenShift: 0, grain: 4, bevel: 0.22, posterize: 6, smoothFilter: false, roughnessBias: 0.05 },
  { id: 'medieval_stone', name: 'Medieval Stone', style: 'Themed', swatch: ['#6B705C', '#A5A58D'], saturation: 0.72, contrast: 1.18, brightness: 0.94, warmth: 0.08, greenShift: -0.02, grain: 20, bevel: 0.3, posterize: 0, smoothFilter: false, roughnessBias: 0.1, tintHex: '#8d7b68', tintStrength: 0.12 },
  { id: 'nordic_frost', name: 'Nordic Frost', style: 'Themed', swatch: ['#A8DADC', '#457B9D'], saturation: 0.76, contrast: 1.1, brightness: 1.1, warmth: -0.26, greenShift: 0.05, grain: 10, bevel: 0.18, posterize: 0, smoothFilter: false, roughnessBias: -0.15, tintHex: '#a8e6ff', tintStrength: 0.2 },
  { id: 'desert_sands', name: 'Desert Sands', style: 'Themed', swatch: ['#E9C46A', '#F4A261'], saturation: 1.12, contrast: 1.08, brightness: 1.08, warmth: 0.28, greenShift: -0.05, grain: 14, bevel: 0.15, posterize: 0, smoothFilter: false, roughnessBias: 0.12, tintHex: '#f6bd60', tintStrength: 0.18 },
  { id: 'bamboo_zen', name: 'Bamboo Zen', style: 'Themed', swatch: ['#74A57F', '#D8F3DC'], saturation: 1.04, contrast: 1.02, brightness: 1.06, warmth: -0.02, greenShift: 0.18, grain: 6, bevel: 0.1, posterize: 0, smoothFilter: true, roughnessBias: 0, tintHex: '#95d5b2', tintStrength: 0.12 },
  { id: 'sakura_dream', name: 'Sakura Dream', style: 'Themed', swatch: ['#FFB7C5', '#8ECAE6'], saturation: 1.18, contrast: 0.98, brightness: 1.1, warmth: 0.16, greenShift: -0.04, grain: 4, bevel: 0.1, posterize: 0, smoothFilter: true, roughnessBias: -0.06, tintHex: '#ffc2d1', tintStrength: 0.2 },
  { id: 'nether_forged', name: 'Nether Forged', style: 'Themed', swatch: ['#9D0208', '#E85D04'], saturation: 1.24, contrast: 1.26, brightness: 0.86, warmth: 0.32, greenShift: -0.16, grain: 18, bevel: 0.28, posterize: 0, smoothFilter: false, roughnessBias: 0.04, tintHex: '#b5171e', tintStrength: 0.2 },
  { id: 'deep_ocean', name: 'Deep Ocean', style: 'Themed', swatch: ['#0077B6', '#00B4D8'], saturation: 1.16, contrast: 1.12, brightness: 0.94, warmth: -0.32, greenShift: 0.08, grain: 8, bevel: 0.16, posterize: 0, smoothFilter: true, roughnessBias: -0.2, tintHex: '#0096c7', tintStrength: 0.22 },
  { id: 'emerald_realm', name: 'Emerald Realm', style: 'Themed', swatch: ['#2D6A4F', '#52B788'], saturation: 1.32, contrast: 1.14, brightness: 1.0, warmth: -0.08, greenShift: 0.24, grain: 10, bevel: 0.22, posterize: 0, smoothFilter: false, roughnessBias: -0.08, tintHex: '#40916c', tintStrength: 0.14 },
  { id: 'obsidian_edge', name: 'Obsidian Edge', style: 'HD', swatch: ['#3C096C', '#10002B'], saturation: 0.86, contrast: 1.34, brightness: 0.78, warmth: -0.1, greenShift: -0.08, grain: 12, bevel: 0.36, posterize: 0, smoothFilter: false, roughnessBias: -0.24, tintHex: '#5a189a', tintStrength: 0.16 },
  { id: 'pastel_kawaii', name: 'Pastel Kawaii', style: 'Art', swatch: ['#FFADAD', '#CAFFBF'], saturation: 1.08, contrast: 0.88, brightness: 1.2, warmth: 0.1, greenShift: 0.06, grain: 0, bevel: 0.08, posterize: 8, smoothFilter: true, roughnessBias: 0.02 },
  { id: 'paper_cut', name: 'Paper Cut', style: 'Art', swatch: ['#F8F9FA', '#ADB5BD'], saturation: 0.65, contrast: 1.02, brightness: 1.12, warmth: 0.04, greenShift: 0, grain: 16, bevel: 0.42, posterize: 5, smoothFilter: false, roughnessBias: 0.22 },
  { id: 'watercolor', name: 'Watercolor', style: 'Art', swatch: ['#8ECAE6', '#F4A261'], saturation: 1.12, contrast: 0.92, brightness: 1.08, warmth: 0.08, greenShift: 0.04, grain: 18, bevel: 0.05, posterize: 7, smoothFilter: true, roughnessBias: 0.14 },
  { id: 'blueprint_tech', name: 'Blueprint Tech', style: 'Art', swatch: ['#1D4ED8', '#93C5FD'], saturation: 0.9, contrast: 1.26, brightness: 0.98, warmth: -0.45, greenShift: 0.02, grain: 6, bevel: 0.4, posterize: 6, smoothFilter: false, roughnessBias: -0.18, tintHex: '#1d4ed8', tintStrength: 0.42 },
  { id: 'autumn_harvest', name: 'Autumn Harvest', style: 'Themed', swatch: ['#D97706', '#B45309'], saturation: 1.24, contrast: 1.1, brightness: 1.0, warmth: 0.34, greenShift: -0.1, grain: 12, bevel: 0.18, posterize: 0, smoothFilter: false, roughnessBias: 0.02, tintHex: '#ea580c', tintStrength: 0.16 },
  { id: 'monochrome_ink', name: 'Monochrome Ink', style: 'Art', swatch: ['#F8F9FA', '#18181B'], saturation: 0.0, contrast: 1.38, brightness: 1.04, warmth: 0, greenShift: 0, grain: 10, bevel: 0.32, posterize: 5, smoothFilter: false, roughnessBias: 0.08 },
];

export function getShaderPreset(id?: string): ShaderPresetDef {
  return SHADER_PRESETS.find((s) => s.id === id) ?? SHADER_PRESETS[0];
}

export function getTexturePack(id?: string): TexturePackDef {
  return TEXTURE_PACKS.find((t) => t.id === id) ?? TEXTURE_PACKS[0];
}
