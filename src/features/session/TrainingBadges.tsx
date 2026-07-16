import { AppIcon, type AppIconName } from '../../components/ui/AppIcon';
import type { Level } from '../../types/training';
import {
  getCategoryIconName,
  getCategoryTone,
  getDetailCategoryIconName,
  getLevelIconName,
  getLevelStyleName,
  getStructureIconName,
  getSubCategoryIconName,
  getSubStructureIconName,
  type VisualTone,
} from './sessionVisuals';

interface IconBadgeProps {
  icon: AppIconName;
  label: string;
  tone?: VisualTone;
  compact?: boolean;
}

export function IconBadge({ icon, label, tone = 'neutral', compact = false }: IconBadgeProps) {
  return (
    <span className={`icon-badge icon-badge--${tone}${compact ? ' icon-badge--compact' : ''}`}>
      <AppIcon name={icon} />
      <span>{label}</span>
    </span>
  );
}

export function StructureBadge({ structure, compact = false }: { structure: string; compact?: boolean }) {
  return <IconBadge icon={getStructureIconName(structure)} label={structure} compact={compact} />;
}

export function SubStructureBadge({ subStructure, compact = false }: { subStructure: string; compact?: boolean }) {
  return <IconBadge icon={getSubStructureIconName(subStructure)} label={subStructure} compact={compact} />;
}

export function SubStructureBadgeList({ subStructures, compact = false }: { subStructures: string[]; compact?: boolean }) {
  return (
    <div className="icon-badge-list">
      {subStructures.map((subStructure) => (
        <SubStructureBadge key={subStructure} subStructure={subStructure} compact={compact} />
      ))}
    </div>
  );
}

export function LevelBadge({ level, compact = false }: { level: Level; compact?: boolean }) {
  return (
    <span className={`level-badge level-badge--${getLevelStyleName(level)}`}>
      <IconBadge icon={getLevelIconName(level)} label={level} compact={compact} />
    </span>
  );
}

export function CategoryBadge({ category, compact = false }: { category: string; compact?: boolean }) {
  return (
    <IconBadge
      icon={getCategoryIconName(category)}
      label={category}
      tone={getCategoryTone(category)}
      compact={compact}
    />
  );
}

export function SubCategoryBadge({ category, subCategory, compact = false }: { category: string; subCategory: string; compact?: boolean }) {
  return (
    <IconBadge
      icon={getSubCategoryIconName(subCategory)}
      label={subCategory}
      tone={getCategoryTone(category, subCategory)}
      compact={compact}
    />
  );
}

export function DetailCategoryBadge({ category, subCategory, detailCategory, compact = false }: { category: string; subCategory: string; detailCategory: string; compact?: boolean }) {
  return (
    <IconBadge
      icon={getDetailCategoryIconName(detailCategory, subCategory)}
      label={detailCategory}
      tone={getCategoryTone(category, subCategory)}
      compact={compact}
    />
  );
}
