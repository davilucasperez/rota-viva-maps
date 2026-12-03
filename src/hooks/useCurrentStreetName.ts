import {ComputedRouteInfo, Coordinates, CustomRoad} from '../types/gps';
import {findNearestCustomRoad} from '../utils/customRoads';

export function extractStreetFromInstruction(
  instruction: string | undefined
): string | null {
  if (!instruction) return null;
  const plain = instruction.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain || /siga em frente pela via/i.test(plain)) return null;

  const match = plain.match(
    /\b(?:na|no|pela|pelo|para a|para o|para|em|até)\s+((?:R\.|Rua|Av\.|Avenida|Al\.|Alameda|Rod\.|Rodovia|Rodoanel|Est\.|Estrada|Trav\.|Travessa|Tv\.|Pç\.|Praça|Praca|Largo|Viad\.|Viaduto|Ponte|Túnel|Tunel|Marginal|Anel|Corredor|Via|Viela|Beco|Calçadão|Contorno|BR-\d+|SP-\d+|MG-\d+|RJ-\d+|PR-\d+|RS-\d+|[A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç'.-]{1,})(?:\s+(?:de|da|do|das|dos|e|[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9][\wÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç'.-]*))*)/i
  );
  if (!match?.[1]) return null;

  const cleaned = match[1]
    .split(/\s+(?:em direção|por|até|para pegar|e siga|e vire)\b/i)[0]
    .replace(/[,;.(].*$/, '')
    .trim();

  if (
    cleaned.length < 3 ||
    /^(?:a|o|um|uma|via|saída|rotatória)$/i.test(cleaned)
  ) {
    return null;
  }
  return cleaned;
}

export function useCurrentStreetName({
  activePosition,
  isNavigating,
  selectedRoute,
  currentStepIndex,
  customRoads = [],
}: {
  activePosition: Coordinates | null;
  isNavigating: boolean;
  selectedRoute: ComputedRouteInfo | null;
  currentStepIndex: number;
  customRoads?: CustomRoad[];
}): string | null {
  const nearestCustomRoad = findNearestCustomRoad(
    activePosition,
    customRoads,
    55
  );

  if (nearestCustomRoad) {
    return nearestCustomRoad.name;
  }

  if (isNavigating) {
    return extractStreetFromInstruction(
      selectedRoute?.steps[currentStepIndex]?.instruction
    );
  }

  return null;
}
