import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  GitMerge,
  Navigation,
  RotateCcw,
  RotateCw,
  Undo2,
} from 'lucide-react';

interface ManeuverIconProps {
  maneuver?: string | null;
  className?: string;
}

export function ManeuverIcon({maneuver, className = 'w-6 h-6'}: ManeuverIconProps) {
  const m = (maneuver || '').toUpperCase();

  if (m.includes('UTURN_LEFT')) {
    return <Undo2 className={className} />;
  }
  if (m.includes('UTURN_RIGHT')) {
    return <RotateCw className={className} />;
  }
  if (m.includes('ROUNDABOUT_LEFT')) {
    return <RotateCcw className={className} />;
  }
  if (m.includes('ROUNDABOUT')) {
    return <RotateCw className={className} />;
  }
  if (m.includes('MERGE')) {
    return <GitMerge className={className} />;
  }
  if (m.includes('LEFT') || m.includes('RAMP_LEFT') || m.includes('FORK_LEFT')) {
    return <CornerUpLeft className={className} />;
  }
  if (m.includes('RIGHT') || m.includes('RAMP_RIGHT') || m.includes('FORK_RIGHT')) {
    return <CornerUpRight className={className} />;
  }
  if (m.includes('DEPART')) {
    return <Navigation className={className} />;
  }
  if (m.includes('ARRIVE') || m.includes('DESTINATION')) {
    return <Flag className={className} />;
  }
  return <ArrowUp className={className} />;
}
