// Gelenke der kleinen Figuren (Meter, Ruhelage, +Z vorne)
export const KIND_GELENKE = [
  ['huefte', null, [0, 0.5, 0]], ['ruecken', 'huefte', [0, 0.59, 0]], ['brust', 'ruecken', [0, 0.69, 0]], ['kopf', 'brust', [0, 0.84, 0]],
  ['armL', 'brust', [0.118, 0.745, 0]], ['ellL', 'armL', [0.225, 0.635, 0]], ['handL', 'ellL', [0.305, 0.515, 0.02]],
  ['armR', 'brust', [-0.118, 0.745, 0]], ['ellR', 'armR', [-0.225, 0.635, 0]], ['handR', 'ellR', [-0.305, 0.515, 0.02]],
  ['beinL', 'huefte', [0.078, 0.47, 0]], ['knieL', 'beinL', [0.082, 0.28, 0.005]], ['fussL', 'knieL', [0.084, 0.09, 0]],
  ['beinR', 'huefte', [-0.078, 0.47, 0]], ['knieR', 'beinR', [-0.082, 0.28, 0.005]], ['fussR', 'knieR', [-0.084, 0.09, 0]],
];
export const AFFE_GELENKE = [
  ['huefte', null, [0, 0.36, 0]], ['brust', 'huefte', [0, 0.52, 0]], ['kopf', 'brust', [0, 0.68, 0.02]],
  ['armL', 'brust', [0.12, 0.6, 0]], ['ellL', 'armL', [0.26, 0.48, 0]], ['handL', 'ellL', [0.37, 0.34, 0.02]],
  ['armR', 'brust', [-0.12, 0.6, 0]], ['ellR', 'armR', [-0.26, 0.48, 0]], ['handR', 'ellR', [-0.37, 0.34, 0.02]],
  ['beinL', 'huefte', [0.08, 0.33, 0]], ['knieL', 'beinL', [0.11, 0.19, 0.01]], ['fussL', 'knieL', [0.12, 0.05, 0]],
  ['beinR', 'huefte', [-0.08, 0.33, 0]], ['knieR', 'beinR', [-0.11, 0.19, 0.01]], ['fussR', 'knieR', [-0.12, 0.05, 0]],
  ['schwanz1', 'huefte', [0, 0.32, -0.12]], ['schwanz2', 'schwanz1', [0, 0.3, -0.28]], ['schwanz3', 'schwanz2', [0, 0.4, -0.41]], ['schwanz4', 'schwanz3', [0, 0.56, -0.43]],
];
