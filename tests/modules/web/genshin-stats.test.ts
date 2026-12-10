import vm from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { createGiStatsCommand } from '../../../src/modules/identity/commands/gistats.js';
import { renderSvgToPng } from '../../../src/modules/web/deadlock-card-png.js';
import {
  GENSHIN_CLIENT_SCRIPT,
  GENSHIN_CLUB_SCRIPT,
  renderGenshinClubPage,
  renderGenshinComparePage,
  renderGenshinPlayerCardSvg,
  renderGenshinStatsPage,
} from '../../../src/modules/web/genshin-pages.js';
import {
  buildGenshinClubReport,
  computeGenshinCompare,
  packGenshinCatalog,
  parseGenshinProfile,
  parseGenshinUid,
} from '../../../src/modules/web/genshin-stats.js';

const sampleCatalog = packGenshinCatalog(
  {
    '10000087': {
      Element: 'Water',
      QualityType: 'QUALITY_ORANGE',
      NameTextMapHash: 1504902330,
      SideIconName: '/ui/UI_AvatarIcon_Side_Neuvillette.png',
      Consts: ['/ui/UI_Talent_S_Neuvillette_01.png'],
      SkillOrder: [10871, 10872, 10875],
      Skills: { '10871': '/ui/Skill_A_Catalyst_MD.png', '10872': '/ui/Skill_S_Neuvillette_01.png', '10875': '/ui/Skill_E_Neuvillette_01.png' },
      ProudMap: { '10871': 8731, '10872': 8732, '10875': 8739 },
    },
  },
  { '210001': { Icon: '/ui/UI_NameCardPic_0_P.jpg' } },
  { '1': { IconPath: '/ui/UI_AvatarIcon_Neuvillette_Circle.png' } },
  { '1541919827': 'Охотник Сумеречного двора', '3933622347': 'Обряд вечного течения' },
  { '1504902330': 'Нёвиллет' },
  {},
);

describe('статистика Genshin Impact (Enka.Network)', () => {
  it('валидирует UID и собирает витрину, CV/RV, грейды, сравнение, клуб, SVG/PNG и клиентский JS', () => {
    expect(parseGenshinUid('700378769')).toBe('700378769');
    expect(parseGenshinUid('1800123456')).toBe('1800123456');
    expect(parseGenshinUid('12345')).toBeNull();
    expect(() => new vm.Script(GENSHIN_CLIENT_SCRIPT)).not.toThrow();
    expect(() => new vm.Script(GENSHIN_CLUB_SCRIPT)).not.toThrow();

    const makeCard = (uid: string, nickname: string, cdSub: number) =>
      parseGenshinProfile(
        uid,
        {
          uid,
          region: 'EU',
          playerInfo: {
            nickname,
            level: 60,
            worldLevel: 9,
            signature: 'Hydro pump',
            nameCardId: 210001,
            finishAchievementNum: 1120,
            towerFloorIndex: 12,
            towerLevelIndex: 3,
            towerStarIndex: 36,
            theaterActIndex: 10,
            theaterStarIndex: 10,
            fetterCount: 42,
            profilePicture: { id: 1 },
          },
          avatarInfoList: [
            {
              avatarId: 10000087,
              propMap: { '4001': { val: '90' }, '1002': { val: '6' } },
              talentIdList: [871, 872, 873],
              fetterInfo: { expLevel: 10 },
              skillLevelMap: { '10871': 10, '10872': 8, '10875': 9 },
              proudSkillExtraLevelMap: { '8731': 3 },
              fightPropMap: { '1': 14695, '2000': 40500, '4': 750, '2001': 1150, '7': 576, '2002': 700, '20': 0.62, '22': 2.88, '23': 1.24, '28': 40, '42': 0.466 },
              equipList: [
                {
                  itemId: 14514,
                  weapon: { level: 90, promoteLevel: 6, affixMap: { '114514': 0 } },
                  flat: {
                    nameTextMapHash: '3933622347',
                    rankLevel: 5,
                    itemType: 'ITEM_WEAPON',
                    icon: 'UI_EquipIcon_Catalyst_Iudex',
                    weaponStats: [
                      { appendPropId: 'FIGHT_PROP_BASE_ATTACK', statValue: 542 },
                      { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 88.2 },
                    ],
                  },
                },
                ...(['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'] as const).map((slot, i) => ({
                  itemId: 9000 + i,
                  reliquary: { level: 21 },
                  flat: {
                    setNameTextMapHash: '1541919827',
                    rankLevel: 5,
                    itemType: 'ITEM_RELIQUARY',
                    icon: `UI_RelicIcon_15031_${i + 1}`,
                    equipType: slot,
                    reliquaryMainstat: { mainPropId: slot === 'EQUIP_DRESS' ? 'FIGHT_PROP_CRITICAL_HURT' : 'FIGHT_PROP_HP_PERCENT', statValue: 46.6 },
                    reliquarySubstats: [
                      { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: i === 4 ? 7.0 : 10.5 },
                      { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: i === 4 ? 0 : cdSub },
                      { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
                    ],
                  },
                })),
              ],
            },
          ],
        },
        sampleCatalog,
      );

    const cardA = makeCard('700000001', '<script>x</script>Hydro', 21.0);
    const cardB = makeCard('700000002', 'Rival', 12.0);
    const neuv = cardA.characters[0]!;
    expect(neuv.name).toBe('Нёвиллет');
    expect(neuv.scaling).toBe('hp');
    expect(neuv.splashUrl).toBe('https://enka.network/ui/UI_Gacha_AvatarImg_Neuvillette.png');
    expect(neuv.talents[0]).toMatchObject({ base: 10, extra: 3, total: 13, crowned: true });
    expect(neuv.sets).toEqual([{ name: 'Охотник Сумеречного двора', count: 4 }]);
    expect(neuv.totalCv).toBe(182);
    expect(['S', 'SS', 'SSS']).toContain(neuv.buildGrade);
    expect(cardA.totalCrowns).toBe(1);

    const html = renderGenshinStatsPage({
      result: { card: cardA, cached: false, stale: false, storedAt: '2026-12-10T09:00:00Z' },
      publicBaseUrl: 'https://vichesuki.bothost.tech/',
    });
    expect(html).toContain('https://vichesuki.bothost.tech/genshin/player/700000001/card.png');
    expect(html).toContain('Разбор билда и советы');
    expect(html).toContain('UI_Gacha_AvatarImg_Neuvillette.png');

    const cmp = computeGenshinCompare(cardA, cardB);
    expect(cmp.shared[0]?.winner).toBe('a');
    expect(renderGenshinComparePage({ cardA, cardB, report: cmp })).toContain('Общие персонажи на витрине');

    const club = buildGenshinClubReport([{ userId: 'u1', card: cardA }, { userId: 'u2', card: cardB }]);
    expect(club.topBuilds[0]?.uid).toBe('700000001');
    expect(renderGenshinClubPage(club)).toContain('Клуб Тейвата');

    const svg = renderGenshinPlayerCardSvg(cardA);
    expect(svg.startsWith('<?xml')).toBe(true);
    expect(svg).not.toContain('<script>');
    const png = renderSvgToPng(svg);
    expect(png.subarray(0, 4).toString('hex')).toBe('89504e47');
  });

  it('команда /gistats проверяет привязку Enka и отдаёт embed с PNG-визиткой', async () => {
    const emptyCard = parseGenshinProfile('700000105', { playerInfo: { nickname: 'Lucidex', level: 39 } }, sampleCatalog);
    const editReply = vi.fn().mockResolvedValue(undefined);
    const svc = {
      getPlayerCard: vi.fn().mockResolvedValue({ card: emptyCard, cached: false, stale: false, storedAt: '2026-12-10T09:00:00Z' }),
      getCompare: vi.fn(),
    };
    const makeInt = (uid: string | null) =>
      ({
        user: { id: 'u1', displayName: 'Lucidex' },
        options: { getString: (k: string) => (k === 'uid' ? uid : null), getUser: () => null },
        editReply,
      }) as never;

    const unlinked = createGiStatsCommand({ linking: { listAccounts: vi.fn().mockResolvedValue([]) }, service: svc });
    await expect(unlinked.execute(makeInt(null), {} as never)).rejects.toThrow('/link');

    const linked = createGiStatsCommand({
      linking: { listAccounts: vi.fn().mockResolvedValue([{ provider: 'enka', externalId: '700000105' }] as never) },
      service: svc,
      publicBaseUrl: 'https://vichesuki.bothost.tech',
    });
    expect(linked.builder.name).toBe('gistats');
    await linked.execute(makeInt(null), {} as never);
    expect(editReply).toHaveBeenCalledTimes(1);
    const payload = editReply.mock.calls[0]?.[0] as { embeds: { data: { title?: string } }[]; files: unknown[] };
    expect(payload.embeds[0]?.data.title).toContain('Lucidex');
    expect(payload.files).toHaveLength(1);
  });
});
