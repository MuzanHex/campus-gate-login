// ---------- Campus illustration ----------
// Everything organic (leaves, bricks, grass) is grown from a seeded random
// generator, so the drawing looks natural but is identical on every visit.
let seed = 11;
function rnd(min = 0, max = 1) {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return min + (seed / 4294967296) * (max - min);
}
const $ = id => document.getElementById(id);
const n = value => value.toFixed(1);
const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');

// An arched opening: x, y is the top left corner
const arch = (x, y, w, h) => `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}Z`;

// Scatter small pointed leaves over soft blobs. Leaves facing the light are paler.
function foliage(blobs, count, size, name) {
    const tones = ['', '', ''];
    for (let i = 0; i < count; i++) {
        const b = blobs[Math.floor(rnd(0, blobs.length))];
        const angle = rnd(0, Math.PI * 2);
        const reach = Math.sqrt(rnd()) * 1.12;
        const x = b.x + Math.cos(angle) * reach * b.rx;
        const y = b.y + Math.sin(angle) * reach * b.ry;
        const light = -Math.sin(angle) * reach - Math.cos(angle) * reach * 0.4 + rnd(-0.6, 0.6);
        const tone = light > 0.55 ? 2 : light > -0.25 ? 1 : 0;
        const turn = rnd(0, Math.PI * 2), s = size * rnd(0.7, 1.4);
        const dx = Math.cos(turn) * s, dy = Math.sin(turn) * s;
        tones[tone] += `M${n(x - dx)} ${n(y - dy)}Q${n(x - dy * 0.7)} ${n(y + dx * 0.7)} ${n(x + dx)} ${n(y + dy)}Q${n(x + dy * 0.7)} ${n(y - dx * 0.7)} ${n(x - dx)} ${n(y - dy)}Z`;
    }
    return tones.map((d, i) => `<path class="${name}-${i}" d="${d}"/>`).join('');
}
const blobShapes = (blobs, name) => blobs.map(b =>
    `<ellipse class="${name}" cx="${n(b.x)}" cy="${n(b.y)}" rx="${n(b.rx * 0.92)}" ry="${n(b.ry * 0.9)}"/>`).join('');

// Grow a branching trunk and report where the branches end
function growTree(x, y, length, width, spread, depth) {
    const tips = [];
    let wood = '';
    (function branch(x, y, angle, length, width, depth) {
        const x2 = x + Math.cos(angle) * length, y2 = y + Math.sin(angle) * length;
        const bend = rnd(-0.12, 0.12) * length;
        wood += `<path d="M${n(x)} ${n(y)}Q${n((x + x2) / 2 + bend)} ${n((y + y2) / 2)} ${n(x2)} ${n(y2)}" stroke-width="${n(width)}"/>`;
        if (depth <= 2) tips.push({ x: x2, y: y2 });
        if (!depth) return;
        const forks = depth > 2 ? 2 : 3;
        for (let i = 0; i < forks; i++) {
            const lean = (i / (forks - 1) - 0.5) * 2 * spread + rnd(-0.12, 0.12);
            branch(x2, y2, angle + lean, length * rnd(0.62, 0.8), width * 0.62, depth - 1);
        }
    })(x, y, -Math.PI / 2 + rnd(-0.05, 0.05), length, width, depth);
    return { tips, wood: `<g class="wood">${wood}</g>` };
}

function grass(count, fromX, toX, fromY, toY, height, skipPath) {
    const tones = ['', ''];
    for (let i = 0; i < count; i++) {
        const x = rnd(fromX, toX), y = rnd(fromY, toY);
        // The path widens from 34 to 165 on each side between y 735 and 960
        if (skipPath && Math.abs(x - 400) < 38 + (y - 735) * 0.6) continue;
        const h = height * rnd(0.5, 1.2);
        tones[i % 2] += `M${n(x)} ${n(y)}q${n(rnd(-1, 1))} ${n(-h * 0.6)} ${n(rnd(-3, 3))} ${n(-h)}`;
    }
    return `<path class="blade-0" d="${tones[0]}"/><path class="blade-1" d="${tones[1]}"/>`;
}

function drawDefs() {
    const stops = list => list.map(([at, color, alpha = 1]) =>
        `<stop offset="${at}" style="stop-color:${color};stop-opacity:${alpha}"/>`).join('');
    const down = (id, list) => `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`;
    const across = (id, list) => `<linearGradient id="${id}">${stops(list)}</linearGradient>`;
    const glow = (id, list) => `<radialGradient id="${id}">${stops(list)}</radialGradient>`;

    let bricks = '';
    for (let row = 0; row < 12; row++) {
        for (let col = -1; col < 8; col++) {
            // same tint on both sides of the tile edge, so the seam is invisible
            const tint = Math.sin((row * 13 + (((col + 8) % 8) * 7)) * 12.9898) * 0.5 + 0.5;
            const x = col * 11 + (row % 2 ? 5.5 : 0);
            bricks += `<rect x="${x + 0.4}" y="${row * 5 + 0.4}" width="10.2" height="4.2" fill="${tint > 0.5 ? '#fff' : '#000'}" opacity="${n(Math.abs(tint - 0.5) * 2) * 0.085}"/>`;
        }
    }
    const joints = times(12, r => `M0 ${r * 5}H88` + times(9, c => `M${c * 11 + (r % 2 ? 5.5 : 0)} ${r * 5}v5`));
    const brick = (id, color) => `<pattern id="${id}" width="88" height="60" patternUnits="userSpaceOnUse">
        <rect width="88" height="60" style="fill:var(${color})"/>${bricks}
        <path d="${joints}" stroke="#000" stroke-opacity=".17" stroke-width=".7"/></pattern>`;

    $('campusDefs').innerHTML =
        brick('brick', '--wall') + brick('brickDark', '--wall-dark') +
        `<pattern id="tiles" width="12" height="14" patternUnits="userSpaceOnUse">
            <rect width="12" height="14" style="fill:var(--roof)"/>
            <path d="M0 0v3a3 3 0 0 0 6 0V0M6 0v3a3 3 0 0 0 6 0V0M-3 7v3a3 3 0 0 0 6 0V7M3 7v3a3 3 0 0 0 6 0V7M9 7v3a3 3 0 0 0 6 0V7" fill="#fff" fill-opacity=".05" stroke="#000" stroke-opacity=".28" stroke-width=".8"/>
        </pattern>` +
        down('stone', [[0, 'var(--stone)'], [1, 'color-mix(in srgb, var(--stone), #000 22%)']]) +
        down('lawn', [[0, 'color-mix(in srgb, var(--lawn), #fff 10%)'], [0.35, 'var(--lawn)'], [1, 'color-mix(in srgb, var(--lawn), #000 35%)']]) +
        down('gravel', [[0, 'color-mix(in srgb, var(--path), #000 12%)'], [1, 'var(--path)']]) +
        down('glass', [[0, 'var(--glass-top)'], [1, 'var(--pane)']]) +
        down('shadeDown', [[0, '#0a0a1e', 0.5], [1, '#0a0a1e', 0]]) +
        down('shadeUp', [[0, '#0a0a1e', 0], [1, '#0a0a1e', 0.38]]) +
        down('haze', [[0, 'var(--sky-low)', 0], [1, 'var(--sky-low)', 0.75]]) +
        down('cloud', [[0, 'var(--cloud)'], [1, 'color-mix(in srgb, var(--cloud), var(--sky-top) 45%)']]) +
        across('sideLight', [[0, '#fff', 0.13], [0.45, '#fff', 0], [1, '#0a0a1e', 0.32]]) +
        across('shadeRight', [[0, '#0a0a1e', 0.5], [1, '#0a0a1e', 0]]) +
        glow('lit', [[0, '#fff3c9'], [0.55, '#ffd27a'], [1, '#e39a45']]) +
        glow('halo', [[0, '#ffcf78', 0.6], [0.35, '#ffc060', 0.25], [1, '#ffb450', 0]]) +
        glow('contact', [[0, '#05081a', 0.5], [1, '#05081a', 0]]) +
        `<filter id="fluffy" x="-20%" y="-40%" width="140%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="4" seed="7"/>
            <feDisplacementMap in="SourceGraphic" scale="34" xChannelSelector="R" yChannelSelector="G"/>
            <feGaussianBlur stdDeviation="2.2"/>
        </filter>`;
}

function drawSky() {
    $('starLayer').innerHTML = times(190, () =>
        `<circle cx="${n(rnd(-500, 1300))}" cy="${n(rnd(-250, 620))}" r="${n(rnd(0.4, 1.3))}" opacity="${n(rnd(0.3, 1))}"/>`);

    const cloud = (x, y, s) => `<g filter="url(#fluffy)" fill="url(#cloud)">` +
        [[0, 0, 62, 13], [-28, -9, 26, 14], [6, -18, 32, 21], [36, -8, 24, 13], [66, 1, 26, 8], [-60, 2, 24, 7]].map(([dx, dy, rx, ry]) =>
            `<ellipse cx="${x + dx * s}" cy="${y + dy * s}" rx="${rx * s}" ry="${ry * s}"/>`).join('') + '</g>';
    $('cloudLayer').innerHTML = cloud(165, 400, 0.95) + cloud(640, 440, 0.8) + cloud(-190, 470, 1.1) + cloud(960, 380, 1.2);
}

function drawTreeline() {
    const row = (y, size, step) => {
        const blobs = [];
        for (let x = -700; x < 1500; x += step * rnd(0.6, 1.3)) {
            blobs.push({ x, y: y - rnd(0, size * 0.9), rx: size * rnd(0.8, 1.4), ry: size * rnd(0.8, 1.3) });
        }
        return blobs;
    };
    const back = row(706, 26, 26), front = row(722, 20, 22);
    $('farLayer').innerHTML =
        `<g class="distant">${blobShapes(back, 'hedge-0')}${foliage(back, 2200, 3, 'hedge')}</g>` +
        `<rect x="-900" y="610" width="2600" height="130" fill="url(#haze)"/>` +
        `<rect class="hedge-0" x="-900" y="718" width="2600" height="16"/>` + blobShapes(front, 'hedge-0') + foliage(front, 2400, 3, 'hedge') +
        `<rect x="-900" y="690" width="2600" height="50" fill="url(#haze)" opacity=".5"/>`;
}

function drawWindow(x, y, w, h) {
    const cx = x + w / 2;
    return `<g class="window">
        <ellipse class="halo" cx="${cx}" cy="${y + h * 0.55}" rx="${w * 1.5}" ry="${h * 1.05}" fill="url(#halo)"/>
        <path d="${arch(x - 5, y - 5, w + 10, h + 5)}" fill="url(#stone)"/>
        <path d="M${cx - 4} ${y - 7}h8l-1.5 9h-5Z" fill="url(#stone)" stroke="#000" stroke-opacity=".2" stroke-width=".6"/>
        <path d="${arch(x - 1, y - 1, w + 2, h + 1)}" fill="#0c0f22" opacity=".75"/>
        <path d="${arch(x + 1, y + 1.5, w - 2, h - 1.5)}" fill="url(#glass)"/>
        <path d="M${x + 2} ${y + h * 0.75}L${x + w - 3} ${y + h * 0.28}v${h * 0.2}L${x + 2} ${y + h * 0.97}Z" fill="#fff" opacity=".1"/>
        <g class="light">
            <path d="${arch(x + 1, y + 1.5, w - 2, h - 1.5)}" fill="url(#lit)"/>
            <path d="M${x + 1} ${y + h}V${y + w / 2}q${w * 0.28} ${h * 0.1} ${w * 0.16} ${h - w / 2}ZM${x + w - 1} ${y + h}V${y + w / 2}q${-w * 0.28} ${h * 0.1} ${-w * 0.16} ${h - w / 2}Z" fill="#a3522a" opacity=".5"/>
        </g>
        <path d="M${cx} ${y + 1}V${y + h}M${x + 1} ${y + w / 2}H${x + w - 1}M${x + 1} ${y + h * 0.68}H${x + w - 1}" stroke="var(--frame)" stroke-width="1.7"/>
        <path d="${arch(x - 1, y - 1, w + 2, h * 0.55)}" fill="url(#shadeDown)" opacity=".7"/>
        <rect x="${x - 7}" y="${y + h}" width="${w + 14}" height="4.5" fill="url(#stone)"/>
        <rect x="${x - 6}" y="${y + h + 4.5}" width="${w + 12}" height="5" fill="url(#shadeDown)" opacity=".7"/>
    </g>`;
}

function drawHall() {
    // Corner stones, alternately long and short
    const quoins = (x, side, from, to) => {
        let out = '';
        for (let y = from, i = 0; y < to - 6; y += 10, i++) {
            const w = i % 2 ? 8 : 13;
            out += `<rect x="${side > 0 ? x : x - w}" y="${y}" width="${w}" height="9.2" fill="url(#stone)"/>`;
        }
        return out;
    };
    const cornice = (x, y, w) => `
        <rect x="${x}" y="${y}" width="${w}" height="4" fill="url(#stone)"/>
        <rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="5" fill="url(#stone)"/>
        <rect x="${x + 12}" y="${y + 9}" width="${w - 24}" height="16" fill="url(#shadeDown)"/>`;
    const columns = [156, 214, 272, 498, 556, 614];
    const windows = columns.map(x => drawWindow(x, 572, 30, 48)).join('') + columns.map(x => drawWindow(x, 654, 30, 56)).join('');

    const shrubs = [];
    for (let x = 148; x < 655; x += rnd(9, 15)) {
        if (Math.abs(x - 400) > 62) shrubs.push({ x, y: 733 - rnd(0, 4), rx: rnd(9, 14), ry: rnd(7, 11) });
    }

    $('hallLayer').innerHTML = `
        <rect x="-900" y="730" width="2600" height="500" fill="url(#lawn)"/>
        <ellipse cx="400" cy="740" rx="330" ry="16" fill="url(#contact)"/>

        <!-- Wings -->
        <rect x="140" y="544" width="520" height="194" fill="url(#brick)"/>
        <path d="M126 546L164 506H636L674 546Z" fill="url(#tiles)"/>
        <path d="M126 546L164 506H636L674 546Z" fill="url(#sideLight)"/>
        <rect x="162" y="503" width="476" height="4.5" rx="2" fill="url(#stone)" opacity=".75"/>
        <rect x="140" y="544" width="520" height="194" fill="url(#sideLight)"/>
        ${quoins(140, 1, 556, 726)}${quoins(660, -1, 556, 726)}
        ${cornice(130, 543, 540)}
        <rect x="140" y="632" width="520" height="5" fill="url(#stone)"/>
        <rect x="140" y="637" width="520" height="7" fill="url(#shadeDown)" opacity=".7"/>
        <rect x="136" y="724" width="528" height="14" fill="url(#stone)"/>
        <rect x="140" y="640" width="520" height="98" fill="url(#shadeUp)"/>

        <g id="windows">${windows}</g>

        <!-- Clock tower stands forward and throws a shadow on the right wing -->
        <path d="M462 552L488 570V738H462Z" fill="url(#shadeRight)"/>
        <rect x="338" y="432" width="124" height="306" fill="url(#brickDark)"/>
        <rect x="338" y="432" width="124" height="306" fill="url(#sideLight)"/>
        ${quoins(338, 1, 446, 726)}${quoins(462, -1, 446, 726)}
        <path d="M400 340V368" stroke="var(--iron)" stroke-width="2"/>
        <circle cx="400" cy="346" r="3.4" fill="var(--iron)"/>
        <path d="M324 434Q378 410 400 356Q422 410 476 434Z" fill="url(#tiles)"/>
        <path d="M400 356Q422 410 476 434H400Z" fill="#0a0a1e" opacity=".24"/>
        ${cornice(326, 431, 148)}
        ${cornice(332, 540, 136)}
        ${[356, 391, 426].map(x => `<path d="${arch(x - 3, 568, 24, 56)}" fill="url(#stone)"/><path d="${arch(x, 571, 18, 53)}" fill="url(#glass)"/><path d="M${x + 9} 571v53M${x} 596h18" stroke="var(--frame)" stroke-width="1.4"/><path d="${arch(x, 571, 18, 26)}" fill="url(#shadeDown)"/><rect x="${x - 6}" y="624" width="30" height="4.5" fill="url(#stone)"/>`).join('')}

        <!-- Clock -->
        <circle cx="401" cy="492" r="35" fill="#05081a" opacity=".35"/>
        <circle cx="400" cy="490" r="34" fill="url(#stone)"/>
        <circle cx="400" cy="490" r="28" fill="var(--clock)" stroke="var(--iron)" stroke-width="1.5"/>
        <path d="${times(12, i => { const a = i * Math.PI / 6, r = i % 3 ? 23 : 20; return `M${n(400 + Math.sin(a) * r)} ${n(490 - Math.cos(a) * r)}L${n(400 + Math.sin(a) * 25.5)} ${n(490 - Math.cos(a) * 25.5)}`; })}" stroke="var(--iron)" stroke-width="1.6"/>
        <g transform="translate(400 490)">
            <path id="hourHand" d="M-1.6 4L-1.1 -14L0 -17L1.1 -14L1.6 4Z" fill="var(--iron)"/>
            <path id="minuteHand" d="M-1.2 5L-.8 -20L0 -24L.8 -20L1.2 5Z" fill="var(--iron)"/>
            <path id="secondHand" d="M0 7V-24M0 7V3" fill="none" stroke="#c2321f" stroke-width=".9" stroke-linecap="round"/>
            <circle r="2.4" fill="var(--iron)"/><circle r="1" fill="#c2321f"/>
        </g>

        <!-- Entrance -->
        <ellipse class="door-halo" cx="400" cy="712" rx="105" ry="75" fill="url(#halo)"/>
        <path d="${arch(361, 652, 78, 86)}" fill="url(#stone)"/>
        <path d="${arch(367, 658, 66, 80)}" fill="#0c0f22" opacity=".6"/>
        <path d="${arch(370, 661, 60, 77)}" fill="var(--bark)"/>
        <path d="M400 661v77M377 700h16v28h-16zM407 700h16v28h-16zM371 692h58" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.6"/>
        <path class="door-light" d="${arch(370, 661, 60, 77)}" fill="url(#lit)"/>
        <path d="${arch(370, 661, 60, 40)}" fill="url(#shadeDown)"/>
        <path d="M354 738h92v5h-92zM347 743h106v6H347z" fill="url(#stone)"/>
        <path d="M354 743h92v2.5h-92z" fill="#000" opacity=".22"/>

        ${blobShapes(shrubs, 'leaf-0')}${foliage(shrubs, 900, 2.4, 'leaf')}

        <!-- Lawn and gravel path -->
        ${grass(1500, -700, 1500, 752, 900, 6, true)}
        <path d="M366 749H434C446 800 500 870 560 960H240C300 870 354 800 366 749Z" fill="url(#gravel)"/>
        <g fill="#000" opacity=".2">${times(260, () => { const y = rnd(756, 900), half = 32 + (y - 749) * 0.55; return `<circle cx="${n(400 + rnd(-half, half))}" cy="${n(y)}" r="${n(rnd(0.4, 1.3))}"/>`; })}</g>
        <path class="path-light" d="M370 749H430C440 800 480 870 520 960H280C320 870 360 800 370 749Z" fill="url(#lit)"/>`;
}

// Spreading roots, a soft shadow and long grass settle a trunk into the ground
const treeFoot = (x, w) => `<ellipse cx="${x + 14}" cy="798" rx="78" ry="9" fill="url(#contact)"/>
    <path d="M${x - w / 2} 768Q${x - w / 2} 792 ${x - w * 1.3} 802H${x + w * 1.3}Q${x + w / 2} 792 ${x + w / 2} 768Z" fill="var(--bark)"/>`;

function drawTrees() {
    const flame = growTree(40, 796, 62, 17, 0.6, 4);
    const canopy = flame.tips.map(t => ({ x: t.x, y: t.y, rx: rnd(17, 26), ry: rnd(9, 14) }));
    const blossom = canopy.map(b => ({ x: b.x, y: b.y - 6, rx: b.rx, ry: b.ry * 0.85 }));
    $('flameTree').innerHTML = `${treeFoot(40, 17)}<g class="shake">${flame.wood}${blobShapes(canopy.slice(0, 24), 'leaf-0')}${foliage(canopy, 2000, 3, 'leaf')}${foliage(blossom, 2400, 2.6, 'bloom')}</g>${grass(110, 8, 76, 800, 807, 11)}`;

    const mango = growTree(766, 796, 48, 15, 0.42, 4);
    const crown = mango.tips.map(t => ({ x: t.x, y: t.y, rx: rnd(16, 24), ry: rnd(14, 21) }));
    $('mangoTree').innerHTML = `${treeFoot(766, 15)}<g class="shake">${mango.wood}${blobShapes(crown, 'leaf-0')}${foliage(crown, 3600, 3.6, 'leaf')}</g>${grass(100, 738, 796, 800, 807, 11)}`;
}

function drawGate() {
    // One gate leaf: spear-topped bars that rise towards the middle
    const leaf = (hinge, dir) => {
        const at = t => hinge + dir * t * 104;
        const topAt = t => 758 - Math.sin(t * Math.PI / 2) * 34;
        let bars = '', spears = '', rings = '';
        for (let i = 0; i <= 11; i++) {
            const t = i / 11, x = at(t), top = topAt(t);
            bars += `M${n(x)} ${n(top)}V852`;
            spears += `M${n(x)} ${n(top - 11)}l2.6 6l-2.6 6l-2.6-6Z`;
            if (i < 11) rings += `<circle cx="${n(at((i + 0.5) / 11))}" cy="794" r="3.4"/>`;
        }
        const curve = offset => 'M' + Array.from({ length: 12 }, (_, i) => `${n(at(i / 11))} ${n(topAt(i / 11) + offset)}`).join('L');
        const rails = `${curve(8)}M${at(0)} 789H${at(1)}M${at(0)} 799H${at(1)}M${at(0)} 846H${at(1)}`;
        return `<path d="${bars}" stroke-width="2.3"/><path d="${rails}" stroke-width="2.8"/><g stroke-width="1.3">${rings}</g>
            <path d="${spears}" class="spear"/><path d="${bars}" class="shine" transform="translate(-.7 0)"/>`;
    };

    // Low wall with railings on both sides
    const fence = (from, to) => {
        let bars = '', tips = '';
        for (let x = from + 6; x < to; x += 10) { bars += `M${x} 778V818`; tips += `M${x} 769l2 5l-2 5l-2-5Z`; }
        const w = to - from;
        return `<path class="rail" d="${bars}M${from} 784H${to}M${from} 811H${to}"/><path class="spear" d="${tips}"/>
            <rect x="${from}" y="822" width="${w}" height="34" fill="url(#brick)"/>
            <rect x="${from}" y="822" width="${w}" height="34" fill="url(#shadeUp)"/>
            <rect x="${from}" y="817" width="${w}" height="6" fill="url(#stone)"/>
            <rect x="${from}" y="823" width="${w}" height="7" fill="url(#shadeDown)" opacity=".8"/>
            <rect x="${from}" y="856" width="${w}" height="12" fill="url(#shadeDown)" opacity=".7"/>`;
    };
    const pillar = x => `
        <ellipse cx="${x}" cy="864" rx="34" ry="7" fill="url(#contact)"/>
        <rect x="${x - 16}" y="744" width="32" height="118" fill="url(#brickDark)"/>
        <rect x="${x - 16}" y="744" width="32" height="118" fill="url(#sideLight)"/>
        <path d="M${x - 19} 852h38v11h-38zM${x - 22} 738h44v7h-44zM${x - 18} 733h36v5h-36z" fill="url(#stone)"/>
        <rect x="${x - 16}" y="745" width="32" height="10" fill="url(#shadeDown)"/>
        <g class="lamp">
            <circle class="halo" cx="${x}" cy="712" r="62" fill="url(#halo)"/>
            <path d="M${x - 5} 733l2-5h6l2 5z" fill="var(--iron)"/>
            <path d="M${x - 5} 727L${x - 8} 704H${x + 8}L${x + 5} 727Z" fill="url(#glass)" stroke="var(--iron)" stroke-width="1.4"/>
            <path class="light" d="M${x - 5} 727L${x - 8} 704H${x + 8}L${x + 5} 727Z" fill="url(#lit)"/>
            <path d="M${x} 704v23" stroke="var(--iron)" stroke-width="1"/>
            <path d="M${x - 11} 704Q${x - 3} 700 ${x} 691Q${x + 3} 700 ${x + 11} 704Z" fill="var(--iron)"/>
            <circle cx="${x}" cy="690" r="2" fill="var(--iron)"/>
            <rect x="${x - 14}" y="686" width="28" height="48" fill="transparent"/>
        </g>`;

    $('gateLayer').innerHTML = `
        ${fence(-900, 264)}${fence(536, 1700)}
        <g class="gate"><rect x="294" y="715" width="212" height="140" fill="transparent"/>
            <g class="leaf leaf-left">${leaf(296, 1)}</g><g class="leaf leaf-right">${leaf(504, -1)}</g>
        </g>
        ${pillar(278)}${pillar(522)}
        ${grass(900, -700, 1500, 862, 870, 11, true)}${grass(1100, -700, 1500, 885, 912, 17, true)}`;
}

drawDefs();
drawSky();
drawTreeline();
drawHall();
drawTrees();
drawGate();
$('fireflies').innerHTML = times(14, () =>
    `<i style="left:${n(rnd(4, 96))}%;top:${n(rnd(66, 95))}%;animation-delay:-${n(rnd(0, 12))}s;animation-duration:${n(rnd(8, 14))}s"></i>`);

// ---------- Playing with the scene ----------
const world = $('world');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Nearer layers shift further as the pointer moves, which gives depth
const DEPTHS = { starLayer: 2, sun: 3, cloudLayer: 7, farLayer: 5, hallLayer: 9, flameTree: 15, mangoTree: 15, gateLayer: 20 };
document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || calm.matches) return;
    const x = 0.5 - event.clientX / innerWidth, y = 0.5 - event.clientY / innerHeight;
    for (const [id, depth] of Object.entries(DEPTHS)) {
        $(id).style.translate = `${n(x * depth * 2)}px ${n(y * depth * 0.5)}px`;
    }
});

document.querySelectorAll('#windows .window').forEach(el =>
    el.addEventListener('click', () => el.classList.toggle('lit')));
document.querySelectorAll('.lamp').forEach(el =>
    el.addEventListener('click', () => el.classList.toggle('switched')));

// Shake a tree: blossoms or leaves drop from where it was touched
function shakeTree(tree, colors) {
    tree.addEventListener('click', event => {
        if (calm.matches) return;
        const part = tree.querySelector('.shake');
        part.getAnimations().forEach(a => a.cancel());
        part.animate([0, 1.6, -1.3, 0.8, -0.4, 0].map(a => ({ transform: `skewX(${a}deg)` })), { duration: 900, easing: 'ease-out' });
        const box = scene.getBoundingClientRect();
        for (let i = 0; i < 20; i++) {
            const petal = document.createElement('b');
            petal.className = 'petal';
            petal.style.left = event.clientX - box.left + (Math.random() - 0.5) * 130 + 'px';
            petal.style.top = event.clientY - box.top + (Math.random() - 0.5) * 40 + 'px';
            petal.style.background = `var(${colors[i % colors.length]})`;
            scene.append(petal);
            const fall = (box.bottom - event.clientY) * (0.7 + Math.random() * 0.25), drift = (Math.random() - 0.3) * 120;
            petal.animate([
                { transform: 'translate(0, 0) rotate(0)', opacity: 1 },
                { transform: `translate(${drift}px, ${fall * 0.45}px) rotate(200deg) rotateX(60deg)`, opacity: 1, offset: 0.45 },
                { transform: `translate(${drift * 0.5}px, ${fall}px) rotate(420deg)`, opacity: 1, offset: 0.9 },
                { transform: `translate(${drift * 0.5}px, ${fall}px) rotate(420deg)`, opacity: 0 }
            ], { duration: 2200 + Math.random() * 1800, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => petal.remove());
        }
    });
}
