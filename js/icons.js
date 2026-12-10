// 얇은 라인(스트로크) SVG 아이콘 모음. 이모지를 대체합니다.
// 모든 아이콘은 currentColor를 사용하므로 부모 요소의 text color를 그대로 따라갑니다.
(function () {
  const ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

  const ICONS = {
    home: [
      'M3.5 11.5 12 4l8.5 7.5',
      'M5.5 10v8.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V10',
    ],
    sunrise: [
      'M12 3.5v3.5',
      'M6.3 8.3l2.1 2.1',
      'M17.7 8.3l-2.1 2.1',
      'M3 17.5h18',
      'M6.2 17.5a5.8 5.8 0 0 1 11.6 0',
      'M2 21h20',
    ],
    timer: [
      'M9 2.5h6',
      'M12 5v2.2',
      'M12 21a7.8 7.8 0 1 0 0-15.6 7.8 7.8 0 0 0 0 15.6Z',
      'M12 13.2V9.5',
    ],
    book: [
      'M12 6.2c-1.7-1.3-3.9-2-6-2-.9 0-1.7.1-2.5.3v13.7c.8-.2 1.6-.3 2.5-.3 2.1 0 4.3.7 6 2 1.7-1.3 3.9-2 6-2 .9 0 1.7.1 2.5.3V4.5c-.8-.2-1.6-.3-2.5-.3-2.1 0-4.3.7-6 2Z',
      'M12 6.2v13.7',
    ],
    pin: [
      'M12 21s6.5-5.9 6.5-11A6.5 6.5 0 1 0 5.5 10c0 5.1 6.5 11 6.5 11Z',
      'M12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z',
    ],
    settings: [
      'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
      'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H2.5a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.1 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H8.5a1.65 1.65 0 0 0 1-1.51V2.5a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1h.09a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z',
    ],
    trophy: [
      'M8 3.5h8v3.8a4 4 0 0 1-8 0V3.5Z',
      'M8 5H5.2a2.8 2.8 0 0 0 2.8 4.6',
      'M16 5h2.8A2.8 2.8 0 0 1 16 9.6',
      'M10.2 11.2v2.6',
      'M13.8 11.2v2.6',
      'M7.2 20.5h9.6',
      'M9 20.5c0-2 1.1-2.8 3-2.8s3 .8 3 2.8',
    ],
    edit: [
      'M17.3 3.3a2.5 2.5 0 0 1 3.5 3.5L8.5 19.1 3.5 20.5l1.4-5Z',
      'M15.5 5.1l3.4 3.4',
    ],
    trash: [
      'M4 6.5h16',
      'M9 6.5v-2a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 4.5v2',
      'M18.3 6.5l-.8 13a2 2 0 0 1-2 1.9H8.5a2 2 0 0 1-2-1.9l-.8-13',
      'M10.2 11v6',
      'M13.8 11v6',
    ],
    arrowLeft: [
      'M19.5 12h-15',
      'M11.5 5l-7 7 7 7',
    ],
    chevronLeft: ['M14.5 5.5l-6.5 6.5 6.5 6.5'],
    chevronRight: ['M9.5 5.5l6.5 6.5-6.5 6.5'],
    chevronUp: ['M5.5 14.5l6.5-6.5 6.5 6.5'],
    chevronDown: ['M5.5 9.5l6.5 6.5 6.5-6.5'],
    plus: [
      'M12 4.5v15',
      'M4.5 12h15',
    ],
    calendar: [
      'M4.5 4.75h15A1 1 0 0 1 20.5 5.75v13.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V5.75a1 1 0 0 1 1-1Z',
      'M8 3v3.2',
      'M16 3v3.2',
      'M3.5 9.5h17',
    ],
    check: [
      'M4.5 12.5l5 5L19.5 7',
    ],
    shoe: [
      'M3.5 17h15a2 2 0 0 0 2-2.2c-.15-1.3-1.1-2-2.6-2.6-2-.8-3.3-1.9-4.3-3.6-.4-.7-1.2-1-2-.7l-3.6 1.4c-.7.3-1.1 1-1.1 1.7v3a2.5 2.5 0 0 1-2.5 2.5h-.9a1 1 0 0 1-1-1v-1.7',
    ],
    dumbbell: {
      vb: '10 26 76 44',
      w: 4.6,
      shapes: [
        'M13 48h8m10 0h34m10 0h8',
        { rect: [21, 35, 10, 26, 4] },
        { rect: [65, 35, 10, 26, 4] },
        { d: 'M35 29v38m26-38v38', w: 3.2 },
      ],
    },
    pushup: {
      vb: '10 21 74 51',
      w: 4.6,
      shapes: [
        { circle: [75, 30, 5.7] },
        'M15 62l4-7 22-9 22-9a4 4 0 0 1 5.3 4L69 62h9',
        { d: 'M13 69h10m41 0h16', w: 3.2 },
      ],
    },
    plank: {
      vb: '10 26 75 46',
      w: 4.6,
      shapes: [
        { circle: [74, 35, 5.7] },
        'M15 62l3-8 23-4 21-5a5 5 0 0 1 6 5l-1 12h13',
        { d: 'M13 69h10m38 0h21', w: 3.2 },
      ],
    },
    situp: {
      vb: '19 25 67 52',
      w: 4.6,
      shapes: [
        { circle: [28, 34, 6] },
        'M25 45l15 19c2 3 6 4 9 0l13-15 10 18h9M31 51l12-4 9-7',
        { d: 'M34 74h18m18 0h13', w: 3.2 },
      ],
    },
    squat: {
      vb: '22 16 57 69',
      w: 4.6,
      shapes: [
        { circle: [49, 25, 6] },
        'M26 60l15-22a6 6 0 0 1 6-2l23 8h6M26 60a4 4 0 0 0 5 6l20-9-6 18h13',
        { d: 'M40 82h20M70 44h6', w: 3.2 },
      ],
    },
    hang: {
      vb: '13 16 70 65',
      w: 4.6,
      shapes: [
        { d: 'M16 19h64', w: 3.2 },
        { circle: [48, 37, 5.5] },
        'M33 19l2 21 8 10v14l-2 14m22-59-2 21-8 10v14l2 14m-12-15h10M39 45l4 5h10l4-5',
      ],
    },
    running: {
      vb: '13 14 65 65',
      w: 4.6,
      shapes: [
        { circle: [61, 23, 5.8] },
        'M43 55l12-21m-1 1 9 13 12-8m-22-4-14-3-9 12M43 55l18 8 5 13M43 55l-9 15-16 4',
        { d: 'M16 52h12m-8-11h5', w: 3.2 },
      ],
    },
    hourglass: [
      'M6.5 3.5h11',
      'M6.5 20.5h11',
      'M7.5 3.5c0 4 3 5.7 4.5 7-1.5 1.3-4.5 3-4.5 7',
      'M16.5 3.5c0 4-3 5.7-4.5 7 1.5 1.3 4.5 3 4.5 7',
    ],
  };

  function shapeTag(shape, baseWidth) {
    if (typeof shape === 'string') {
      return `<path d="${shape}" stroke-width="${baseWidth}"/>`;
    }
    if (shape.circle) {
      const [cx, cy, r] = shape.circle;
      return `<circle cx="${cx}" cy="${cy}" r="${r}" stroke-width="${shape.w || baseWidth}"/>`;
    }
    if (shape.rect) {
      const [x, y, w, h, rx] = shape.rect;
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 0}" stroke-width="${shape.w || baseWidth}"/>`;
    }
    return `<path d="${shape.d}" stroke-width="${shape.w || baseWidth}"/>`;
  }

  function svg(name, className) {
    const icon = ICONS[name];
    if (!icon) return '';
    if (Array.isArray(icon)) {
      const pathTags = icon.map((d) => `<path d="${d}"/>`).join('');
      return `<svg class="icon${className ? ' ' + className : ''}" ${ATTRS}>${pathTags}</svg>`;
    }
    const vb = icon.vb || '0 0 24 24';
    const baseWidth = icon.w || 1.6;
    const shapeTags = icon.shapes.map((s) => shapeTag(s, baseWidth)).join('');
    return `<svg class="icon${className ? ' ' + className : ''}" viewBox="${vb}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${shapeTags}</svg>`;
  }

  window.Icons = { svg };
})();
