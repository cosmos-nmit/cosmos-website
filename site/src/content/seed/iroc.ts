/* IRoC-U 2026 · ASCEND technical content, from the team's proposal report (Dec 2025).
   Static (it changes rarely), so it lives in code. No costs or team ID by design. */

export interface AscendPart {
  id: string;
  title: string;
  text: string;
  dim?: string;
  /** part sits below the frame (drawn dashed in the plan-view fallback) */
  under?: boolean;
  /** hotspot position on the fallback diagram (plan + side elevation, 960 × 560), as fractions of its width/height */
  fx: number;
  fy: number;
}

export const ascend = {
  name: 'ASCEND',
  line: 'An autonomous micro-UAV for GPS-denied, Mars-like exploration.',
  intro:
    'ASCEND explores a GPS-denied, Mars-like arena with no external navigation aids: no GNSS, pseudolites or reflectors. It downloads target features from its base, searches the arena, logs what it finds relative to its start point, then lands on the base to recharge and fly a second sortie.',
  pills: ['≈ 1.67 kg AUW', '450 mm Quad-X', 'GPS-denied', 'Edge AI'],

  /* Parts shown by the 3D breakdown and the plan-view fallback. */
  parts: [
    { id: 'prop', title: 'Propeller', text: '9045: 9-inch diameter, 4.5-inch pitch, glass fibre / polycarbonate', dim: '9 × 4.5 in', fx: 0.061, fy: 0.087 },
    { id: 'motor', title: 'Brushless motor', text: 'Emax ECOII-2807, 900KV, ×4', dim: '2807 · 900KV', fx: 0.484, fy: 0.188 },
    { id: 'arm', title: 'Frame arm', text: 'F450-style 450 mm wheelbase, glass fibre and polyamide nylon', dim: '450 mm diag.', fx: 0.402, fy: 0.671 },
    { id: 'frame', title: 'Centre plates', text: 'Glass-fibre top and bottom plates; arms cut and drilled in-house', fx: 0.237, fy: 0.611 },
    { id: 'jetson', title: 'Jetson Orin Nano', text: 'Mission computer: VIO, planning, YOLOv8, ROS 2 (up to 40 TOPS)', fx: 0.302, fy: 0.518 },
    { id: 'camera', title: 'RealSense D435i', text: 'Stereo depth + RGB + IMU for visual-inertial odometry; USB 3.0 to the Jetson', fx: 0.302, fy: 0.343 },
    { id: 'fc', title: 'Pixhawk 6C Mini', text: 'Flight controller (STM32H743): 400 Hz+ attitude and rate loops', fx: 0.776, fy: 0.675, under: true },
    { id: 'esc', title: '4-in-1 ESC', text: 'Skystars KO45: 45 A continuous, BLHeli 32, DShot', fx: 0.852, fy: 0.696, under: true },
    { id: 'batt', title: 'Battery', text: 'Bonka 4S 4200 mAh 35C LiPo, 14.8 V, XT60, ≈ 400 g', dim: '62.16 Wh', fx: 0.812, fy: 0.754, under: true },
    { id: 'lidar', title: 'TF-Luna LiDAR', text: 'Downward 1D ranging, 0.2–8 m, for altitude hold and landing', fx: 0.846, fy: 0.805, under: true },
    { id: 'flow', title: 'Optical flow', text: 'Downward flow sensor wired to the Pixhawk: the hardware safety net', fx: 0.776, fy: 0.800, under: true },
    { id: 'gear', title: 'Landing contacts', text: 'In-house landing gear with planar contacts for the charging dock', fx: 0.729, fy: 0.875, under: true },
  ] as AscendPart[],

  /* Brief of system specification (proposal §6). Multi-line values use \n. */
  specs: [
    ['Aircraft category', 'Micro-class UAV (< 2.0 kg)\nMultirotor, Quad-X'],
    ['All-up weight', '1.67 kg (± 100 g)\nincluding battery and payloads'],
    ['Dimensions', '450 mm diagonal wheelbase\n≈ 360 × 360 × 180 mm (L × W × H)'],
    ['Power', '14.8 V nominal (4S LiPo)\nHover ≈ 205 W · peak ≈ 650 W'],
    ['Battery', '4200 mAh / 14.8 V (62.16 Wh)\n35C discharge, 3C fast charge'],
    ['Flight time', '13–14 min per charge\n(hover / slow cruise)'],
    ['Propulsion', '4 × 2807 BLDC, 900KV\n4 × 9045 propellers'],
    ['Onboard compute', 'NVIDIA Jetson Orin Nano\nPixhawk 6C Mini (STM32H7)'],
    ['Navigation sensors', 'VIO: RealSense D435i\nAltitude: TF-Luna (0.2–8 m)\nBackup: optical flow (Matek 3901-L0X)'],
    ['Communication', 'Wi-Fi 6 (5.8 GHz), image and log\ntransfer only after docking'],
    ['Charging', '10 A high-current interface\nfor fast turnaround'],
    ['Safety', 'Auto-land on VIO loss or low battery\nLT4320 reverse-polarity protection\nRC kill switch as last resort'],
  ] as [string, string][],

  /* The four autonomous mission phases. */
  phases: [
    { t: 'Seeding', d: 'On the base, ASCEND downloads the seed images of the target features over the base Wi-Fi and extracts their features on board.' },
    { t: 'Search', d: 'It takes off and traverses the arena on visual-inertial odometry, with LiDAR altitude and optical flow holding it steady over Mars-like terrain.' },
    { t: 'Detection', d: 'YOLOv8 and onboard feature matching find the geological targets; ASCEND logs each one’s coordinates relative to the start point and captures verification images.' },
    { t: 'Return & dock', d: 'It flies back, aligns on the ArUco markers with a downward camera and lands on the planar contact pads to charge and hand over its log.' },
  ],

  /* Twin-sortie mission timeline (full mission simulation M-01), in minutes. */
  sortie: {
    limit: 45,
    rows: [
      { name: 'Sortie 1 · search', s: 0, e: 12, state: 'active', note: '00:00–12:00' },
      { name: 'Dock & 3C fast charge', s: 12, e: 32, state: 'crit', note: '12:00–32:00' },
      { name: 'Sortie 2 · re-verification', s: 32, e: 41, state: 'active', note: '32:00–41:00' },
      { name: 'Log download', s: 41, e: 41, state: 'milestone', note: 'after 41:00' },
    ],
  },

  /* Emergency response matrix (proposal §7). */
  failsafes: [
    { e: 'VIO / Jetson freeze', level: 'Level 1 · fatal', detect: 'MAVLink watchdog on the 30 Hz vision pose: no data for more than 0.5 s', response: 'Pixhawk switches its EKF to the optical-flow sensor and enters FlowHold; resumes if the Jetson recovers, otherwise lands vertically.' },
    { e: 'Low battery', level: 'Mission', detect: 'Voltage sensing on the power module', response: 'Smart return to base, so the drone can charge and fly another sortie.' },
    { e: 'Critical battery', level: 'Level 1 · fatal', detect: 'Voltage below 3.3 V per cell', response: 'Lands immediately, to prevent LiPo damage or a mid-air power cut.' },
    { e: 'Geofence breach', level: 'Level 2 · mission', detect: 'EKF position touches a virtual cylinder 1 m inside the arena boundary', response: 'The flight controller overrides the Jetson, brakes and refuses further motion outwards: an invisible wall.' },
    { e: 'Propeller loss', level: 'Fatal', detect: 'Spike in IMU gyro variance', response: 'Motors disarm. A quadcopter cannot fly on three props; cutting power limits damage.' },
  ],

  /* Hardware list (proposal §3), without prices. */
  components: [
    { name: 'NVIDIA Jetson Orin Nano', role: 'Companion computer', spec: 'On a carrier board; UART link to the Pixhawk' },
    { name: 'Pixhawk 6C Mini', role: 'Flight controller', spec: 'STM32H743; IMU, magnetometer, barometer' },
    { name: 'Intel RealSense D435i', role: 'Depth camera', spec: 'Stereo depth + RGB + IMU; USB 3.0 Type-C' },
    { name: 'TF-Luna', role: 'LiDAR sensor', spec: '0.2–8 m; UART / I2C; altitude hold and terrain following' },
    { name: 'Optical flow sensor', role: 'Position hold', spec: 'ThoneFlow / PMW3901 class; UART / I2C; GPS-denied hover' },
    { name: 'Emax ECOII-2807', role: 'Brushless motors ×4', spec: '900KV; 4S–6S; M5 shaft; 19 × 19 mm mount' },
    { name: 'Skystars KO45', role: '4-in-1 ESC', spec: '45 A continuous; BLHeli 32; 3–6S; 30.5 mm stack' },
    { name: '9045 propellers', role: 'Lift ×4', spec: 'Glass fibre / polycarbonate; M5 nut' },
    { name: 'Bonka 4S LiPo', role: 'Main power', spec: '14.8 V, 4200 mAh, 35C; XT60; ≈ 400 g' },
    { name: '450 mm chassis', role: 'Frame', spec: 'Glass fibre and polyamide nylon; F450-style' },
    { name: 'Intel Wi-Fi 6E AX210', role: 'Wireless module', spec: 'M.2 Key E on the carrier board' },
  ],

  /* Novelty in the overall proposal (§9). */
  novelties: [
    { key: 'dual', title: 'Dual-layer navigation', kicker: 'The safety-net protocol', text: 'The Jetson runs a high-fidelity VIO pipeline fused with LiDAR for mapping. An optical-flow sensor wired straight to the Pixhawk is a hardware safety net: if the Jetson crashes or VIO drifts over featureless sand, the drone hands over to FlowHold instead of flying away.' },
    { key: 'dock', title: 'Vision-aligned contact-pad docking', kicker: 'Precision in software', text: 'Large planar contact pads replace pogo pins that need millimetre precision. ArUco markers on the dock and a downward camera give position and yaw, shifting precision from a fragile mechanism into software.' },
    { key: 'twin', title: 'Twin-sortie energy management', kicker: 'Two chances to score', text: 'The base doubles as an actively cooled charging chamber: a fan forces air through the battery bay during the 3C charge. Lighter 2807 motors and a 4200 mAh pack allow a 12-minute and a 9-minute flight with a 20-minute turnaround.' },
    { key: 'edge', title: 'Edge-native seeding', kicker: 'Kilobytes, not video', text: 'The Jetson matches features against the downloaded seed images on board and sends back only the verified result, a small packet instead of a video stream, so scoring survives a noisy RF environment.' },
  ],
};
