import type {
  AchievementId,
  CharacterClass,
  EquipmentCategory,
  LootDef,
} from '../../engine/types';

// Illuminated gunmetal radial stage so dark-noir cutouts pop cleanly off dark cards
const ICON_STAGE =
  'bg-[radial-gradient(circle_at_50%_45%,#464652_0%,#25252d_65%,#141419_100%)] ring-1 ring-inset ring-white/15';

export function ClassPortraitSvg({
  characterClass,
  className = 'w-16 h-16',
}: {
  characterClass: CharacterClass;
  className?: string;
}) {
  return (
    <img
      src={`/assets/art/classes/${characterClass}.png`}
      alt={`${characterClass} portrait`}
      className={`${className} rounded-lg object-cover border border-zinc-700 bg-black shadow-md`}
    />
  );
}

export function RealEstateArtSvg({
  propertyId,
  className = 'w-28 h-16',
}: {
  propertyId: string;
  className?: string;
}) {
  return (
    <img
      src={`/assets/art/realestate/${propertyId}.png`}
      alt={propertyId}
      className={`${className} rounded object-cover border border-zinc-600 bg-black shadow`}
    />
  );
}

export function EquipmentArtSvg({
  itemId,
  category,
  className = 'w-14 h-14',
}: {
  itemId: string;
  category?: EquipmentCategory;
  className?: string;
}) {
  const borderClass =
    category === 'weapon'
      ? 'border-red-800/70'
      : category === 'protection'
        ? 'border-sky-800/70'
        : category === 'vehicle'
          ? 'border-amber-800/70'
          : 'border-zinc-600/80';

  return (
    <div
      className={`${className} rounded-lg border ${borderClass} ${ICON_STAGE} p-1 shadow-md flex items-center justify-center overflow-hidden`}
    >
      <img
        src={`/assets/art/equipment/${itemId}.png`}
        alt={itemId}
        className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
      />
    </div>
  );
}

export function LootArtSvg({
  lootId,
  rarity,
  className = 'w-14 h-14',
}: {
  lootId: string;
  rarity: LootDef['rarity'];
  className?: string;
}) {
  const borderClass =
    rarity === 'rare'
      ? 'border-amber-500'
      : rarity === 'uncommon'
        ? 'border-sky-500'
        : 'border-zinc-500';

  return (
    <div
      className={`${className} rounded-lg border-2 ${borderClass} ${ICON_STAGE} p-1 shadow-md flex items-center justify-center overflow-hidden`}
    >
      <img
        src={`/assets/art/loot/${lootId}.png`}
        alt={lootId}
        className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
      />
    </div>
  );
}

export function AchievementBadgeSvg({
  id,
  tier,
  className = 'w-14 h-14',
}: {
  id: AchievementId;
  tier: number;
  className?: string;
}) {
  const locked = tier <= 0;
  const styleClass = locked
    ? 'border-zinc-600'
    : tier >= 4
      ? 'border-amber-500'
      : 'border-red-600';

  return (
    <div
      className={`${className} rounded-xl border-2 ${styleClass} ${ICON_STAGE} p-1 shadow-inner flex items-center justify-center overflow-hidden`}
    >
      <img
        src={`/assets/art/badges/${id}.png`}
        alt={`${id} tier ${tier}`}
        className={`w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
          locked ? 'grayscale opacity-65 brightness-125' : ''
        }`}
      />
    </div>
  );
}
