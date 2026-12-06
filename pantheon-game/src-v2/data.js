// PANTHEON — THE NAMELESS
// 세계관·수치·도감 데이터. 원전과 게임 창작을 분리해 기록한다.

export const ELEMENTS = {
  thunder: { id: 'thunder', name: '뇌전', color: 0x8fb4ff, css: '#8fb4ff', icon: '뇌' },
  frost:   { id: 'frost',   name: '서리', color: 0x9ef0ff, css: '#9ef0ff', icon: '빙' },
  solar:   { id: 'solar',   name: '태양', color: 0xffcf6a, css: '#ffcf6a', icon: '양' },
  earth:   { id: 'earth',   name: '대지', color: 0xd9a45b, css: '#d9a45b', icon: '지' },
  storm:   { id: 'storm',   name: '폭풍', color: 0xa88bff, css: '#a88bff', icon: '풍' },
  water:   { id: 'water',   name: '원해', color: 0x54e0cb, css: '#54e0cb', icon: '해' },
  void:    { id: 'void',    name: '공허', color: 0xd8cff0, css: '#d8cff0', icon: '공' },
};

export const RELICS = {
  // ── 그리스 ─────────────────────────────────────────────
  hades_helm: {
    id: 'hades_helm', realm: 'greek', element: 'thunder', name: '하데스의 투구', en: 'Helm of Darkness',
    kind: 'passive', icon: '투', desc: '회피 재사용 대기 −25%, 회피 무적 +0.1초.',
    flavor: '키클롭스가 벼린 투구. 쓴 자는 신의 눈에도 보이지 않는다.',
    apply(p) { p.stats.dashCd *= 0.75; p.stats.dashIframe += 0.1; },
  },
  styx_oath: {
    id: 'styx_oath', realm: 'greek', element: 'thunder', name: '스틱스의 맹세', en: 'Oath of Styx',
    kind: 'passive', icon: '맹', desc: '여정당 1회, 치명상을 받으면 HP 40%로 되살아난다.',
    flavor: '신들조차 스틱스의 물 위에서 맹세하면 어길 수 없다.',
    apply(p) { p.stats.revive += 1; },
  },
  cerberus_fang: {
    id: 'cerberus_fang', realm: 'greek', element: 'thunder', name: '케르베로스의 송곳니', en: 'Fang of Cerberus',
    kind: 'skill', icon: '견', desc: 'Q/E/R — 그림자 사냥개 세 마리를 풀어 적을 추격시킨다. 각 24 피해.',
    flavor: '지하의 문을 지키던 세 머리의 이빨이 하나씩 남았다.',
    cd: 9, cast(G) { G.castShadowHounds(3, 24); },
  },
  // ── 북유럽 ─────────────────────────────────────────────
  mjolnir_shard: {
    id: 'mjolnir_shard', realm: 'norse', element: 'frost', name: '묠니르의 파편', en: 'Shard of Mjölnir',
    kind: 'skill', icon: '뢰', desc: 'Q/E/R — 전방 6m에 뇌격을 내리친다. 60 피해와 1.2초 기절.',
    flavor: '부러진 망치의 조각도 천둥을 부를 수 있다.',
    cd: 8, cast(G) { G.castGroundSmash(6, 60, 1.2, 0x9ef0ff); },
  },
  wolf_fang: {
    id: 'wolf_fang', realm: 'norse', element: 'frost', name: '늑대의 송곳니', en: 'Fang of Fenrir',
    kind: 'passive', icon: '늑', desc: '기본 공격이 3초간 출혈을 남긴다. 초당 4 피해.',
    flavor: '펜리르의 이빨이 남긴 상처는 아물지 않는다.',
    apply(p) { p.stats.bleed = 4; },
  },
  yggdrasil_leaf: {
    id: 'yggdrasil_leaf', realm: 'norse', element: 'frost', name: '세계수의 잎', en: 'Leaf of Yggdrasil',
    kind: 'passive', icon: '엽', desc: '5초마다 HP 3을 회복한다.',
    flavor: '이그드라실의 잎은 죽은 자의 상처도 덮는다.',
    apply(p) { p.stats.regen = 3; },
  },
  // ── 이집트 ─────────────────────────────────────────────
  horus_eye: {
    id: 'horus_eye', realm: 'egypt', element: 'solar', name: '호루스의 눈', en: 'Eye of Horus',
    kind: 'skill', icon: '안', desc: 'Q/E/R — 0.7초 응시 후 전방으로 태양 광선을 쏜다. 100 피해.',
    flavor: '온전히 회복된 눈은 어둠 속의 형체를 태운다.',
    cd: 10, cast(G) { G.castSunBeam(100); },
  },
  maat_feather: {
    id: 'maat_feather', realm: 'egypt', element: 'solar', name: '마트의 깃털', en: 'Feather of Ma\'at',
    kind: 'passive', icon: '우', desc: '치명타율 20%, 치명타 피해 1.8배.',
    flavor: '깃털보다 무거운 심장은 영원을 얻지 못한다.',
    apply(p) { p.stats.critChance += 0.2; p.stats.critMult = 1.8; },
  },
  anubis_scale: {
    id: 'anubis_scale', realm: 'egypt', element: 'solar', name: '심장의 저울', en: 'Scales of Anubis',
    kind: 'skill', icon: '저', desc: 'Q/E/R — 주변 적의 현재 HP 25%를 깎는다. 보스는 8%.',
    flavor: '저울은 힘을 재지 않는다. 남은 목숨의 무게를 잰다.',
    cd: 12, cast(G) { G.castJudgment(0.25, 0.08); },
  },
  // ── 한국·동이 ───────────────────────────────────────────
  bronze_helm: {
    id: 'bronze_helm', realm: 'korea', element: 'earth', name: '청동 투구', en: 'Bronze Helm',
    kind: 'passive', icon: '동', desc: '받는 피해가 15% 줄어든다.',
    flavor: '구리 머리, 쇠 이마. 적은 그를 괴물로 보았다.',
    apply(p) { p.stats.damageReduction += 0.15; },
  },
  fog_drum: {
    id: 'fog_drum', realm: 'korea', element: 'earth', name: '안개의 북', en: 'Drum of Mist',
    kind: 'skill', icon: '고', desc: 'Q/E/R — 안개 충격파로 주변 45 피해와 1.5초 기절.',
    flavor: '북소리가 안개를 몰아 전군을 한 몸처럼 움직였다.',
    cd: 9, cast(G) { G.castShockwave(7, 45, 1.5); },
  },
  chiu_axe: {
    id: 'chiu_axe', realm: 'korea', element: 'earth', name: '치우의 도끼', en: 'Axe of Chiyou',
    kind: 'skill', icon: '월', desc: 'Q/E/R — 1.2초 동안 회전하며 0.2초마다 20 피해를 준다.',
    flavor: '동아시아 최초의 금속 무기라 전해지는 도끼.',
    cd: 10, cast(G) { G.castWhirlwind(1.2, 20); },
  },
  // ── 일본 ───────────────────────────────────────────────
  kusanagi: {
    id: 'kusanagi', realm: 'japan', element: 'storm', name: '쿠사나기', en: 'Kusanagi no Tsurugi',
    kind: 'skill', icon: '검', desc: 'Q/E/R — 전방으로 폭풍 참격을 베어낸다. 120 피해, 관통.',
    flavor: '뱀의 꼬리에서 나온 검. 풀을 베듯 폭풍을 가른다.',
    cd: 7, cast(G) { G.castStormSlash(120); },
  },
  yatagarasu: {
    id: 'yatagarasu', realm: 'japan', element: 'storm', name: '야타가라스', en: 'Yatagarasu',
    kind: 'passive', icon: '조', desc: '이동 속도 +15%. 회피할 때 스치는 적에게 25 피해.',
    flavor: '세 발의 까마귀가 길을 인도했다.',
    apply(p) { p.stats.moveSpeed *= 1.15; p.stats.dashDamage += 25; },
  },
  izumo_sake: {
    id: 'izumo_sake', realm: 'japan', element: 'storm', name: '이즈모의 술', en: 'Sake of Izumo',
    kind: 'passive', icon: '주', desc: '적을 처치할 때마다 HP 4를 회복한다.',
    flavor: '여덟 번 빚은 술이 여덟 머리를 잠재웠다.',
    apply(p) { p.stats.healOnKill += 4; },
  },
  // ── 메소포타미아 ───────────────────────────────────────
  tablet_fate: {
    id: 'tablet_fate', realm: 'mesopotamia', element: 'water', name: '운명의 서판', en: 'Tablet of Destinies',
    kind: 'passive', icon: '판', desc: '스킬 재사용 대기 시간 −20%.',
    flavor: '서판을 쥔 자의 명령이 곧 운명이었다.',
    apply(p) { p.stats.skillCd *= 0.8; },
  },
  apsu_water: {
    id: 'apsu_water', realm: 'mesopotamia', element: 'water', name: '압수의 물', en: 'Water of Apsû',
    kind: 'skill', icon: '수', desc: 'Q/E/R — 주변을 얼려 55 피해와 2초 둔화.',
    flavor: '신들이 태어나기 전의 담수. 닿는 것을 굳게 한다.',
    cd: 9, cast(G) { G.castFrostNova(7, 55, 2); },
  },
  tiamat_scale: {
    id: 'tiamat_scale', realm: 'mesopotamia', element: 'water', name: '티아마트의 비늘', en: 'Scale of Tiamat',
    kind: 'passive', icon: '린', desc: '12초마다 30의 보호막을 얻는다.',
    flavor: '원초의 바다가 남긴 비늘 한 장은 창을 튕겨냈다.',
    apply(p) { p.stats.shieldRegen = 30; },
  },
};

export const REALMS = [
  {
    id: 'greek', culture: '그리스', chapter: 'I',
    name: '스틱스의 여울', en: 'THE FORD OF STYX',
    element: 'thunder', accent: 0x7f9cff, accentCss: '#7f9cff', glow: 0x2a3a7a,
    sky: ['#070a16', '#141b3a', '#3a2a4a'], ground: 0x181c30,
    tagline: '지하의 문이 열려 있다. 강은 이름을 씻어 간다.',
    bossWeak: 'thunder',
    waves: [
      [ { id: 'shade', n: 6 }, { id: 'fury', n: 2 } ],
      [ { id: 'shade', n: 5 }, { id: 'hound', n: 3 }, { id: 'fury', n: 3 } ],
    ],
    enemies: {
      shade: { head: 'hood', weapon: null, name: '스틱스의 망령', rig: 'humanoid', kind: 'grunt', hp: 32, dmg: 8, speed: 3.3, scale: 1.0, color: 0x6a74a2, eye: 0xa8c0ff },
      hound: { name: '케르베로스의 새끼', rig: 'beast', kind: 'charger', hp: 42, dmg: 11, speed: 5.4, scale: 1.0, color: 0x525878, eye: 0xff8a5c },
      fury:  { name: '복수의 여신', rig: 'flyer', kind: 'ranged', hp: 30, dmg: 9, speed: 2.6, scale: 1.0, color: 0x8a5a72, eye: 0xffc46a },
      titan: { name: '타르타로스의 거인', rig: 'brute', kind: 'brute', hp: 120, dmg: 15, speed: 1.9, scale: 1.25, color: 0x666480, eye: 0xff5a4a },
    },
    boss: {
      id: 'hades', name: '하데스', en: 'HADES', title: '지하의 왕', rig: 'hades',
      hp: 1500, dmg: 14, element: 'thunder', weakness: 'thunder', scale: 1.0, color: 0x3d467e, eye: 0x9fc0ff,
    },
    relics: ['hades_helm', 'styx_oath', 'cerberus_fang'],
    codex: [
      { id: 'g_place', name: '스틱스의 여울', en: 'Ford of Styx', type: 'place',
        myth: '그리스 신화에서 스틱스는 하데스 영역을 둘러싼 강이다. 죽은 자는 뱃사공 카론을 통해 건너고, 신들은 이 물 위에서 맹세하면 그것을 어길 수 없다고 여겼다. 아킬레우스가 이 강에 담겨 불사를 얻었다는 이야기도 여기에 붙는다.',
        creation: '게임의 무대는 스틱스와 아케론이 만나는 여울. 물은 죽은 자의 이름을 씻어 내며, 신좌의 균열로 이름을 잃은 신들이 이곳에 모여든다.' },
      { id: 'g_hades', name: '하데스', en: 'Hades', type: 'god',
        myth: '크로노스와 레아의 아들. 제우스·포세이돈과 추첨으로 지하세계를 맡았다. 상징은 왕홀(또는 쌍갈래 창), 키클롭스가 만든 투명 투구, 케르베로스, 지하의 열쇠. 아내는 페르세포네이며, 지하세계는 그의 이름과 같은 곳으로 불렸다.',
        creation: '게임에서 하데스는 이름을 잃은 신좌의 수문장으로 그려진다. 원전에 없는 2페이즈 「타르타로스의 손」과 영혼 파도를 무기로 쓰는 연출은 모두 창작이다.' },
      { id: 'g_cerb', name: '케르베로스의 새끼', en: 'Pups of Cerberus', type: 'beast',
        myth: '케르베로스는 지하의 문을 지키는 세 머리 개다. 산 자가 들어오지 못하고 죽은 자가 나가지 못하게 한다. 헤라클레스가 그를 끌고 나온 것이 열두 과업 중 하나로 전해진다.',
        creation: '본편에는 등장하지 않는 새끼들을 게임 오리지널 적으로 만들었다. 무리로 달려들어 덤비는 돌진형이다.' },
      { id: 'g_fury', name: '복수의 여신', en: 'Erinyes', type: 'beast',
        myth: '에리니에스(푸리아이)는 피의 복수를 집행하는 여신들이다. 살해·혈족 모욕 같은 죄를 쫓으며, 오레스테스 신화에서 중요한 역할을 한다.',
        creation: '게임에서는 지상에서 떠다니며 저주를 쏘는 원거리 적으로 재해석했다. 날개 달린 형상은 창작이다.' },
      { id: 'g_helm', name: '하데스의 투구', en: 'Helm of Darkness', type: 'relic',
        myth: '키클롭스가 하데스에게 준 투구로, 쓴 자를 보이지 않게 만든다고 전해진다. 신들조차 그를 피했다는 이야기가 있다.',
        creation: '회피 성능을 강화하는 패시브 유물로 구현했다. 투명화 중 피해를 흘리는 수치는 게임 밸런스용 창작이다.' },
    ],
    sources: [
      { label: 'Wikipedia — Hades', url: 'https://en.wikipedia.org/wiki/Hades' },
      { label: 'Mythology Unbound — Hades', url: 'https://uen.pressbooks.pub/mythologyunbound/chapter/hades/' },
    ],
  },

  {
    id: 'norse', culture: '북유럽', chapter: 'II',
    name: '이그드라실의 뿌리', en: 'ROOTS OF YGGDRASIL',
    element: 'frost', accent: 0x7fe3ff, accentCss: '#7fe3ff', glow: 0x1d4a56,
    sky: ['#050b12', '#0e2630', '#294a52'], ground: 0x101e22,
    tagline: '세계수의 뿌리가 얼어붙고, 꼬리를 문 뱀이 몸을 푼다.',
    bossWeak: 'thunder',
    waves: [
      [ { id: 'draugr', n: 6 }, { id: 'raven', n: 2 } ],
      [ { id: 'draugr', n: 5 }, { id: 'wolf', n: 3 }, { id: 'jotunn', n: 2 } ],
    ],
    enemies: {
      draugr: { head: 'helm', weapon: 'blade', name: '드라우그', rig: 'humanoid', kind: 'grunt', hp: 38, dmg: 9, speed: 3.2, scale: 1.05, color: 0x4a6a5c, eye: 0x9effc8 },
      wolf:   { name: '서리 늑대', rig: 'beast', kind: 'charger', hp: 46, dmg: 12, speed: 5.8, scale: 1.0, color: 0x74889a, eye: 0x9ef0ff },
      raven:  { name: '룬의 까마귀', rig: 'flyer', kind: 'ranged', hp: 34, dmg: 10, speed: 3.0, scale: 0.95, color: 0x3c4460, eye: 0xbfa6ff },
      jotunn: { name: '흐림투르사', rig: 'brute', kind: 'brute', hp: 140, dmg: 16, speed: 1.7, scale: 1.35, color: 0x56707e, eye: 0x7fe3ff },
    },
    boss: {
      id: 'jormungandr', name: '요르문간드', en: 'JÖRMUNGANDR', title: '세계를 두른 뱀', rig: 'serpent',
      hp: 1900, dmg: 15, camZoom: 1.36, element: 'frost', weakness: 'thunder', scale: 1.0, color: 0x3f7a6c, eye: 0xc7ff6a,
    },
    relics: ['mjolnir_shard', 'wolf_fang', 'yggdrasil_leaf'],
    codex: [
      { id: 'n_place', name: '이그드라실의 뿌리', en: 'Roots of Yggdrasil', type: 'place',
        myth: '이그드라실은 아홉 세계를 잇는 거대한 물푸레나무다. 뿌리 아래에는 지혜의 샘과 미미르의 우물이 있고, 뱀 니드호그가 뿌리를 갉는다고 전해진다.',
        creation: '게임의 무대는 얼어붙은 뿌리 사이의 공터. 니드호그 대신 요르문간드의 독이 뿌리를 침식한다는 설정을 더했다.' },
      { id: 'n_jorm', name: '요르문간드', en: 'Jörmungandr', type: 'god',
        myth: '로키와 앙그르보다의 자식. 오딘이 바다에 던졌고, 몸이 너무 커져 미드가르드를 한 바퀴 둘러 자기 꼬리를 문다. 라그나로크에서 토르와 싸워 서로를 죽이며, 토르는 독에 맞아 아홉 걸음 만에 쓰러진다.',
        creation: '게임에서는 「꼬리를 놓은 자」로 각색해 2페이즈에서 독의 바다가 아레나를 덮는다. 다중 머리 연출과 독 웅덩이는 창작이다.' },
      { id: 'n_wolf', name: '서리 늑대', en: 'Frost Wolves', type: 'beast',
        myth: '북유럽 신화의 늑대는 펜리르가 대표적이다. 신들의 결박을 끊고 라그나로크에서 오딘을 삼킨다. 스케일과 관련된 늑대들도 여러 서사에 등장한다.',
        creation: '펜리르의 혈족이라는 설정의 돌진형 적. 게임용으로 서리 오라를 두르게 했다.' },
      { id: 'n_mjolnir', name: '묠니르의 파편', en: 'Shard of Mjölnir', type: 'relic',
        myth: '묠니르는 토르의 망치로, 천둥과 번개를 일으키며 산을 부순다고 전해진다. 손잡이가 짧아진 것은 로키의 장난 때문이라는 이야기가 있다.',
        creation: '부러진 파편을 주워 쓰는 설정은 게임 창작. 뇌격 강타 스킬로 구현했다.' },
    ],
    sources: [
      { label: 'Wikipedia — Jörmungandr', url: 'https://en.wikipedia.org/wiki/J%C3%B6rmungandr' },
      { label: 'Britannica — Jormungand', url: 'https://kids.britannica.com/students/article/Jormungand/311921' },
    ],
  },

  {
    id: 'egypt', culture: '이집트', chapter: 'III',
    name: '두아트의 모래바다', en: 'THE DUAT',
    element: 'solar', accent: 0xffcf6a, accentCss: '#ffcf6a', glow: 0x6a4a1a,
    sky: ['#120b06', '#3a2410', '#7a4a1e'], ground: 0x2a2014,
    tagline: '심장이 깃털보다 무거우면, 이름은 두 번 죽는다.',
    bossWeak: 'solar',
    waves: [
      [ { id: 'mummy', n: 6 }, { id: 'scorpion', n: 2 } ],
      [ { id: 'mummy', n: 5 }, { id: 'apep', n: 3 }, { id: 'ammit', n: 1 }, { id: 'scorpion', n: 3 } ],
    ],
    enemies: {
      mummy:    { head: 'skull', weapon: null, name: '두아트의 무미아', rig: 'humanoid', kind: 'grunt', hp: 40, dmg: 9, speed: 2.9, scale: 1.0, color: 0x8a7a5a, eye: 0xffcf6a },
      scorpion: { head: 'hood', weapon: 'spear', name: '스콜피온맨', rig: 'humanoid', kind: 'ranged', hp: 36, dmg: 10, speed: 2.8, scale: 1.05, color: 0x6a4a2a, eye: 0xff8a3a },
      apep:     { name: '아펩의 새끼', rig: 'serpentSmall', kind: 'charger', hp: 48, dmg: 12, speed: 4.6, scale: 0.7, color: 0x3a4a2a, eye: 0xff5a3a },
      ammit:    { name: '아메미트', rig: 'brute', kind: 'brute', hp: 150, dmg: 17, speed: 1.6, scale: 1.3, color: 0x5a4a3a, eye: 0xff3a2a },
    },
    boss: {
      id: 'anubis', name: '아누비스', en: 'ANUBIS', title: '심장을 저울에 올리는 자', rig: 'anubis',
      hp: 2200, dmg: 16, element: 'solar', weakness: 'solar', scale: 1.0, color: 0x3a3228, eye: 0xffd97a,
    },
    relics: ['horus_eye', 'maat_feather', 'anubis_scale'],
    codex: [
      { id: 'e_place', name: '두아트', en: 'Duat', type: 'place',
        myth: '두아트는 이집트 신화의 저승이자 태양이 밤 동안 지나가는 길이다. 「두 진리의 전당」에서 죽은 자의 심장이 마트의 깃털과 저울질된다.',
        creation: '게임의 무대는 두아트의 모래바다. 저울의 파편이 모래 위에 떠다니며, 심판이 끝나지 않은 영혼들이 배회한다.' },
      { id: 'e_anubis', name: '아누비스', en: 'Anubis', type: 'god',
        myth: '잭칼의 머리를 한 장의 신. 미라 제작과 무덤을 수호하며, 두 진리의 전당에서 심장의 저울을 지킨다. 검은색은 사막이 아니라 나일의 비옥한 흙과 재생을 상징했다.',
        creation: '게임에서는 저울과 사막을 무기로 쓰는 심판자로 그린다. 아메미트를 소환하는 2페이즈와 모래 폭풍은 창작이다.' },
      { id: 'e_ammit', name: '아메미트', en: 'Ammit', type: 'beast',
        myth: '악어의 머리, 사자의 앞몸, 하마의 뒷몸을 한 괴물. 심장이 깃털보다 무거우면 그 심장을 먹어 영혼의 두 번째 죽음을 완성한다.',
        creation: '게임에서는 아누비스가 부리는 중장갑 괴물로 등장한다. 원전과 달리 직접 심장을 먹는 연출은 없다.' },
      { id: 'e_eye', name: '호루스의 눈', en: 'Eye of Horus', type: 'relic',
        myth: '호루스의 눈은 치유와 보호의 상징이다. 세트와의 싸움에서 잃은 눈을 회복한 이야기가 전해지며, 미라의 부적에도 쓰였다.',
        creation: '태양 광선을 발사하는 스킬로 구현했다. 「응시 후 발사」라는 조작감은 게임 창작이다.' },
    ],
    sources: [
      { label: 'Kelsey Museum — Anubis in the Halls of Truth', url: 'https://exhibitions.kelsey.lsa.umich.edu/jackal-gods-ancient-egypt/halls_truth.php' },
      { label: 'Egyptian Museum — Anubis', url: 'https://egyptianmuseum.org/deities-Anubis' },
    ],
  },

  {
    id: 'korea', culture: '한국·동이', chapter: 'IV',
    name: '청동의 안개', en: 'BRONZE MIST',
    element: 'earth', accent: 0xd9a45b, accentCss: '#d9a45b', glow: 0x5a2a1a,
    sky: ['#0d0a06', '#2a1c12', '#5a2a1c'], ground: 0x241a12,
    tagline: '안개가 땅을 삼키면, 청동으로 된 머리가 빛난다.',
    bossWeak: 'solar',
    waves: [
      [ { id: 'bronze', n: 7 }, { id: 'spear', n: 2 } ],
      [ { id: 'bronze', n: 5 }, { id: 'beast', n: 3 }, { id: 'jangseung', n: 2 }, { id: 'spear', n: 2 } ],
    ],
    enemies: {
      bronze:    { head: 'helm', weapon: 'spear', name: '청동 병졸', rig: 'humanoid', kind: 'grunt', hp: 44, dmg: 10, speed: 3.1, scale: 1.0, color: 0x6a5a3a, eye: 0xffb04a },
      spear:     { head: 'helm', weapon: 'spear', name: '안개 창병', rig: 'humanoid', kind: 'ranged', hp: 38, dmg: 11, speed: 3.0, scale: 1.02, color: 0x4a5a4a, eye: 0xc8ffb0 },
      beast:     { name: '안개 짐승', rig: 'beast', kind: 'charger', hp: 52, dmg: 13, speed: 5.6, scale: 1.05, color: 0x3a3a34, eye: 0xff8a4a },
      jangseung: { name: '장승 수호자', rig: 'brute', kind: 'brute', hp: 165, dmg: 18, speed: 1.6, scale: 1.35, color: 0x5a4632, eye: 0xffcf6a },
    },
    boss: {
      id: 'chiu', name: '치우천왕', en: 'CHIYOU', title: '청동의 전쟁신', rig: 'chiu',
      hp: 2500, dmg: 17, element: 'earth', weakness: 'solar', scale: 1.0, color: 0x9a6a34, eye: 0xff7a3a,
    },
    relics: ['bronze_helm', 'fog_drum', 'chiu_axe'],
    codex: [
      { id: 'k_place', name: '청동의 안개', en: 'Bronze Mist', type: 'place',
        myth: '치우가 안개를 일으켜 적을 혼란시켰다는 기록은 『사기』 계열 주석과 여러 전승에 나타난다. 안개는 전술적 연막으로도, 신화적 안개로도 읽힌다.',
        creation: '게임의 무대는 청동 산성과 안개 평원. 안개가 짙어질수록 적의 윤곽이 흐려지는 연출은 게임 창작이다.' },
      { id: 'k_chiu', name: '치우천왕', en: 'Chiyou', type: 'god',
        myth: '고대 중국 기록에서 치우는 전쟁의 신이자 구려족의 수장이다. 형제 81명, 구리 머리와 쇠 이마, 뿔과 짐승의 몸, 모래를 먹는다는 등 괴이한 묘사가 전한다. 황제 헌원과 탁록에서 싸웠고, 한나라 유방이 전쟁 전에 그에게 제사했다는 기록도 있다. 한국 재야 사학은 그를 치우천왕으로 부르지만, 근거 문헌(환단고기·규원사화)의 진위 논란이 학계에서 계속되고 있다.',
        creation: '게임은 원전의 전쟁신 이미지를 중심으로 청동 갑주 거인을 만들었다. 81형제를 환영 병사로 소환하는 2페이즈와 「탁록의 불꽃」은 게임 창작이며, 특정 국가의 역사적 소유권을 주장하지 않는다.' },
      { id: 'k_jangseung', name: '장승 수호자', en: 'Jangseung', type: 'beast',
        myth: '장승은 마을 어귀에 세우던 나무 기둥으로, 마을을 지키는 수호신 역할을 했다. 얼굴을 새겨 잡귀를 쫓는다.',
        creation: '게임에서는 청동 안개에 깨어난 거대한 수호자로 재해석했다. 원전의 마을 수호신 성격을 적대자로 뒤집은 것은 창작이다.' },
      { id: 'k_drum', name: '안개의 북', en: 'Drum of Mist', type: 'relic',
        myth: '고대 전장에서 북과 나팔은 군대의 신호 체계였다. 치우가 북으로 전군을 움직였다는 후대 해석이 있다.',
        creation: '충격파와 기절을 일으키는 스킬로 구현했다. 소리의 파동이 안개를 밀어내는 연출은 창작이다.' },
    ],
    sources: [
      { label: '위키백과 — 치우', url: 'https://ko.wikipedia.org/wiki/%EC%B9%98%EC%9A%B0' },
      { label: '전자신문 — 치우천왕의 부활', url: 'https://www.etnews.com/200207120110' },
    ],
  },

  {
    id: 'japan', culture: '일본', chapter: 'V',
    name: '폭풍의 이즈모', en: 'TEMPEST OF IZUMO',
    element: 'storm', accent: 0xa88bff, accentCss: '#a88bff', glow: 0x3a1a4a,
    sky: ['#08060f', '#1e1030', '#4a1a3a'], ground: 0x1a1220,
    tagline: '여덟 번 빚은 술이 여덟 머리를 잠재운 바다.',
    bossWeak: 'thunder',
    waves: [
      [ { id: 'oni', n: 6 }, { id: 'tengu', n: 2 } ],
      [ { id: 'oni', n: 5 }, { id: 'raiju', n: 3 }, { id: 'tengu', n: 3 }, { id: 'oni_brute', n: 1 } ],
    ],
    enemies: {
      oni:      { head: 'oni', weapon: 'club', name: '오니', rig: 'humanoid', kind: 'grunt', hp: 46, dmg: 11, speed: 3.4, scale: 1.05, color: 0x8a3a3a, eye: 0xffd24a },
      tengu:    { name: '텐구', rig: 'flyer', kind: 'ranged', hp: 36, dmg: 11, speed: 3.2, scale: 1.0, color: 0x3a2a4a, eye: 0xff6a5a },
      raiju:    { name: '뇌수', rig: 'beast', kind: 'charger', hp: 54, dmg: 14, speed: 6.0, scale: 1.0, color: 0x4a4a7a, eye: 0xb0c8ff },
      oni_brute:{ name: '오니 대장', rig: 'brute', kind: 'brute', hp: 180, dmg: 19, speed: 1.7, scale: 1.4, color: 0x6a2a34, eye: 0xffb04a },
    },
    boss: {
      id: 'susanoo', name: '스사노오', en: 'SUSANOO', title: '폭풍의 검신', rig: 'susanoo',
      hp: 2900, dmg: 18, camZoom: 1.36, camLookY: 2.6, element: 'storm', weakness: 'thunder', scale: 1.0, color: 0x3c3a6e, eye: 0xc0b0ff,
    },
    relics: ['kusanagi', 'yatagarasu', 'izumo_sake'],
    codex: [
      { id: 'j_place', name: '폭풍의 이즈모', en: 'Izumo', type: 'place',
        myth: '이즈모는 일본 신화의 땅으로, 스사노오가 내려와 야마타노오로치를 퇴치하고 정착한 곳으로 전해진다. 이즈모 대사는 그와 인연이 깊다.',
        creation: '게임의 무대는 폭풍이 몰아치는 이즈모의 해안. 거대한 도리이와 부서진 배가 떠다니는 연출은 창작이다.' },
      { id: 'j_susanoo', name: '스사노오', en: 'Susanoo-no-Mikoto', type: 'god',
        myth: '이자나기가 요미에서 돌아와 씻을 때 코에서 태어났다. 바다와 폭풍의 신으로, 아마테라스의 동생이다. 하늘에서 난동을 부려 추방된 뒤 이즈모에서 야마타노오로치를 죽이고 꼬리에서 쿠사나기 검을 얻었다.',
        creation: '게임에서는 폭풍을 검으로 다루는 검신으로 그린다. 「야마타노오로치의 여덟 그림자」 2페이즈는 원전의 뱀 퇴치를 환영으로 재구성한 창작이다.' },
      { id: 'j_tengu', name: '텐구', en: 'Tengu', type: 'beast',
        myth: '텐구는 산과 바람을 다스리는 요괴로, 깃털 부채와 긴 코를 가진 모습으로 그려진다. 때로는 검술을 가르치는 존재로도 등장한다.',
        creation: '게임에서는 바람 칼날을 날리는 원거리 적으로 등장한다. 날개와 부채 연출은 원전 도상을 참고하되 단순화했다.' },
      { id: 'j_kusanagi', name: '쿠사나기', en: 'Kusanagi no Tsurugi', type: 'relic',
        myth: '스사노오가 야마타노오로치의 꼬리에서 발견한 검. 처음 이름은 아메노무라쿠모노츠루기였고, 이후 풀을 베는 검으로 불렸다. 일본 삼종신기 중 하나다.',
        creation: '관통하는 폭풍 참격 스킬로 구현했다. 검에서 뻗는 폭풍의 궤적은 게임 창작이다.' },
    ],
    sources: [
      { label: 'Wikipedia — Susanoo-no-Mikoto', url: 'https://en.wikipedia.org/wiki/Susanoo-no-Mikoto' },
      { label: 'Kokugakuin — Susanoo', url: 'https://d-museum.kokugakuin.ac.jp/eos/detail/id=9152' },
    ],
  },

  {
    id: 'mesopotamia', culture: '메소포타미아', chapter: 'VI',
    name: '압수의 원해', en: 'PRIMORDIAL APSÛ',
    element: 'water', accent: 0x54e0cb, accentCss: '#54e0cb', glow: 0x0f4a44,
    sky: ['#040b0c', '#0a2a2a', '#1a4a44'], ground: 0x0d1e20,
    tagline: '신들이 태어나기 전의 바다가, 다시 모든 것을 삼키려 한다.',
    bossWeak: 'storm',
    waves: [
      [ { id: 'ushum', n: 6 }, { id: 'basmu', n: 2 } ],
      [ { id: 'ushum', n: 5 }, { id: 'ugallu', n: 3 }, { id: 'kusarikku', n: 2 }, { id: 'basmu', n: 2 } ],
    ],
    enemies: {
      ushum:    { name: '무슈후슈', rig: 'serpentSmall', kind: 'charger', hp: 52, dmg: 13, speed: 4.8, scale: 0.9, color: 0x2a6a5a, eye: 0xffd24a },
      basmu:    { name: '바슈무', rig: 'serpentSmall', kind: 'ranged', hp: 42, dmg: 12, speed: 3.0, scale: 1.0, color: 0x3a5a4a, eye: 0x9effb0 },
      ugallu:   { name: '우갈루', rig: 'brute', kind: 'brute', hp: 170, dmg: 18, speed: 1.7, scale: 1.3, color: 0x5a4a2a, eye: 0xff8a3a },
      kusarikku:{ head: 'horned', weapon: 'club', name: '쿠사리쿠', rig: 'humanoid', kind: 'grunt', hp: 48, dmg: 11, speed: 3.2, scale: 1.1, color: 0x6a5a44, eye: 0xffcf6a },
    },
    boss: {
      id: 'tiamat', name: '티아마트', en: 'TIAMAT', title: '원초의 바다', rig: 'tiamat',
      hp: 3400, dmg: 19, camZoom: 1.56, camLookY: 2.9, element: 'water', weakness: 'storm', scale: 1.0, color: 0x2e7a70, eye: 0xffe06a,
    },
    relics: ['tablet_fate', 'apsu_water', 'tiamat_scale'],
    codex: [
      { id: 'm_place', name: '압수의 원해', en: 'Apsû', type: 'place',
        myth: '압수는 신들이 태어나기 전의 담수, 티아마트는 짠 바다다. 『에누마 엘리시』는 두 물이 섞여 신들이 생겨났다고 노래한다.',
        creation: '게임의 무대는 압수의 물이 솟는 원해. 물 위에 뜬 점토 신전과 서판 조각은 창작이다.' },
      { id: 'm_tiamat', name: '티아마트', en: 'Tiamat', type: 'god',
        myth: '『에누마 엘리시』의 원초의 바다이자 신들의 어머니. 압수가 죽자 11마리 괴물을 만들어 전쟁을 일으키고, 운명의 서판을 킨구에게 준다. 마르두크가 사악한 바람으로 그를 붙잡아 죽이고, 시신을 갈라 하늘과 땅을 만든다.',
        creation: '원전에는 티아마트의 용 형상이 확정되어 있지 않다. 게임의 세 머리 용 형상과 「운명의 서판」 광선은 후대 도상과 게임 창작을 섞은 해석이다.' },
      { id: 'm_tablet', name: '운명의 서판', en: 'Tablet of Destinies', type: 'relic',
        myth: '운명의 서판을 쥔 자는 신들의 운명을 명할 수 있었다. 티아마트가 킨구에게 주었고, 마르두크가 빼앗아 아누에게 넘겼다.',
        creation: '스킬 재사용 대기를 줄이는 패시브로 구현했다. 서판이 물리적 아이템으로 떠다니는 연출은 창작이다.' },
      { id: 'm_ugallu', name: '우갈루', en: 'Ugallu', type: 'beast',
        myth: '티아마트가 만든 11괴물 중 하나. 사자의 머리와 사람의 몸을 한 거대한 폭풍의 짐승으로 묘사된다.',
        creation: '게임에서는 느리지만 강한 중장갑 적으로 등장한다. 폭풍의 갈기를 두른 모습은 창작이다.' },
    ],
    sources: [
      { label: 'Wikipedia — Tiamat', url: 'https://en.wikipedia.org/wiki/Tiamat' },
      { label: 'World History Encyclopedia — Tiamat', url: 'https://www.worldhistory.org/Tiamat/' },
      { label: 'ORACC — Tiamat', url: 'http://oracc.ub.uni-muenchen.de/amgg/listofdeities/tiamat/index.html' },
    ],
  },
];

export const FINAL_REALM = {
  id: 'heart', culture: '균열', chapter: 'VII',
  name: '판테온의 심장', en: 'THE HEART OF PANTHEON',
  element: 'void', accent: 0xe8e2d0, accentCss: '#e8e2d0', glow: 0x2a2440,
  sky: ['#050508', '#12101e', '#2a2038'], ground: 0x14121c,
  tagline: '모든 이름이 지워진 자리. 마지막 이름이 너를 기다린다.',
  bossWeak: 'void',
  waves: [],
  enemies: {},
  boss: {
    id: 'nameless', name: '무명신', en: 'THE NAMELESS', title: '이름을 잃은 자', rig: 'nameless',
    hp: 4200, dmg: 20, camZoom: 1.58, camLookY: 3.1, element: 'void', weakness: 'void', scale: 1.12, color: 0x2a2640, eye: 0xf0e8ff,
  },
  relics: [],
  codex: [
    { id: 'h_place', name: '판테온의 심장', en: 'Heart of Pantheon', type: 'place',
      myth: '실제 신화에는 존재하지 않는 장소다. 여러 신화의 신좌를 하나로 묶는 게임 오리지널 개념이다.',
      creation: '모든 신화의 이름이 모이는 상징적 중심. 이름을 잃은 신들의 기억이 결정이 되어 쌓여 있다.' },
    { id: 'h_nameless', name: '무명신', en: 'The Nameless', type: 'god',
      myth: '원전 없음. 그리스·북유럽·이집트·동이·일본·메소포타미아의 신화를 하나로 잇기 위해 만든 게임 오리지널 최종 보스다.',
      creation: '플레이어가 모은 유물과 똑같은 기술을 되돌려 쓰는 거울형 보스. 이름을 돌려줄지, 가져갈지 선택하는 두 결말이 있다.' },
  ],
  sources: [],
};

export const ORDER = ['greek', 'norse', 'egypt', 'korea', 'japan', 'mesopotamia', 'heart'];

export const META_UPGRADES = [
  { id: 'hp', name: '굳어진 육체', desc: '최대 HP +10', cost: [60, 120, 220], max: 3 },
  { id: 'atk', name: '벼려진 손', desc: '공격력 +8%', cost: [80, 160, 300], max: 3 },
  { id: 'dash', name: '가벼운 발', desc: '회피 재사용 −8%', cost: [100, 220], max: 2 },
  { id: 'skill', name: '깊은 기억', desc: '스킬 재사용 −7%', cost: [110, 240], max: 2 },
  { id: 'memory', name: '기억의 그릇', desc: '획득 기억 +20%', cost: [90, 180, 320], max: 3 },
];

export const ENDINGS = {
  return: {
    title: '이름을 돌려주다',
    en: 'THE NAMES RETURNED',
    lines: [
      '너는 손에 쥔 이름들을 하나씩 신좌에 돌려놓았다.',
      '하데스는 지하의 문을 다시 닫았고, 요르문간드는 바다로 돌아갔다.',
      '아누비스는 저울을 세웠고, 치우는 안개 속으로 사라졌다.',
      '스사노오의 폭풍이 잦아들고, 티아마트의 물이 물러났다.',
      '그리고 너의 이름은 남지 않았다.',
      '신들은 다시 불리고, 인간은 너를 기억하지 못한다.',
      '그것으로 충분했다.',
    ],
  },
  take: {
    title: '이름을 가져가다',
    en: 'THE NAME TAKEN',
    lines: [
      '너는 신좌에 돌려줄 대신, 모든 이름을 삼켰다.',
      '천둥이 네 목소리가 되고, 서리가 네 숨결이 되었다.',
      '저울은 네 손에 들렸고, 폭풍은 네 뒤를 따랐다.',
      '신들은 이름을 잃고 너를 두려워한다.',
      '이제 아무도 너를 부르지 않는다. 부를 이름이 없기 때문이다.',
      '너는 마지막 신이 되었고, 그 신은 아무에게도 기도받지 않는다.',
    ],
  },
};

export const TIPS = [
  '회피에는 무적 시간이 있다. 붉은 경고가 꺼지기 직전에 구르면 피할 수 있다.',
  '보스의 약점 원소로 때리면 균형이 무너져 더 큰 피해를 준다.',
  '유물은 여정 내내 유지된다. 원소를 겹쳐 약점을 노려 보라.',
  '스킬은 적의 공격을 끊을 수 있다. 기절·빙결은 보스에게도 통한다.',
  '신명 게이지는 피해를 주고받으면 차오른다. F로 해방하라.',
];
