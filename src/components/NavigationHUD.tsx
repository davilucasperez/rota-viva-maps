import {useEffect, useRef} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ComputedRouteInfo,
  Coordinates,
  GpsPositionState,
  LocationEndpoint,
} from '../types/gps';
import {
  computeHaversineMeters,
  formatDistance,
  formatDuration,
  formatEtaClock,
  formatSpeedKmh,
} from '../utils/formatters';
import {
  pickGoogleFemalePtBrVoice,
  speakPtBrWithGoogleFemale,
} from '../utils/voice';
import {ManeuverIcon} from './ManeuverIcon';
import {SpeedLimitSign} from './SpeedLimitSign';

interface NavigationHUDProps {
  route: ComputedRouteInfo;
  destination: LocationEndpoint | null;
  gps: GpsPositionState;
  activePosition: Coordinates | null;
  currentStepIndex: number;
  onStepChange: (nextIndex: number) => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  isSimulating: boolean;
  onToggleSimulation: () => void;
  onStopNavigation: () => void;
  speedLimitKmh?: number | null;
}

export function NavigationHUD({
  route,
  destination,
  gps,
  activePosition,
  currentStepIndex,
  onStepChange,
  voiceEnabled,
  onToggleVoice,
  isSimulating,
  onToggleSimulation,
  onStopNavigation,
  speedLimitKmh = null,
}: NavigationHUDProps) {
  const steps = route.steps;
  const currentStep = steps[currentStepIndex] ?? steps[0];
  const nextStep = steps[currentStepIndex + 1] ?? null;
  const lastSpokenRef = useRef<string>('');
  const preferredVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const lastSpeedAlertAtRef = useRef<number>(0);

  // Resolve Google female pt-BR voice as soon as browser voices finish loading
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;

    const refreshVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      preferredVoiceRef.current = pickGoogleFemalePtBrVoice(voices);
    };

    refreshVoice();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoice);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoice);
    };
  }, []);

  // Compute remaining distance & duration from currentStepIndex onward
  const remainingSteps = steps.slice(currentStepIndex);
  const remainingDistanceMeters = remainingSteps.reduce(
    (acc, s) => acc + s.distanceMeters,
    0
  );
  const ratio =
    route.distanceMeters > 0
      ? Math.min(1, remainingDistanceMeters / route.distanceMeters)
      : 1;
  const remainingDurationMillis = Math.round(route.durationMillis * ratio);

  // Distance from activePosition to current step end
  const distToManeuver =
    activePosition && currentStep?.endLocation
      ? computeHaversineMeters(activePosition, currentStep.endLocation)
      : currentStep?.distanceMeters ?? 0;

  // Speak maneuver in pt-BR using Google female voice when step changes
  useEffect(() => {
    if (!('speechSynthesis' in window)) return;
    if (!voiceEnabled) {
      lastSpokenRef.current = '';
      window.speechSynthesis.cancel();
      return;
    }
    if (!currentStep) return;

    const key = `${route.id}:${currentStepIndex}`;
    if (lastSpokenRef.current === key) return;
    lastSpokenRef.current = key;

    window.speechSynthesis.cancel();
    const text =
      currentStepIndex === steps.length - 1
        ? `Em ${formatDistance(currentStep.distanceMeters)}, ${currentStep.instruction}. Você chegará ao destino.`
        : `Em ${formatDistance(currentStep.distanceMeters)}, ${currentStep.instruction}`;
    const utterance = new SpeechSynthesisUtterance(text);

    const voice =
      preferredVoiceRef.current ??
      pickGoogleFemalePtBrVoice(window.speechSynthesis.getVoices());
    if (voice) {
      preferredVoiceRef.current = voice;
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = 'pt-BR';
    }

    utterance.rate = 1.03;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }, [voiceEnabled, currentStep, currentStepIndex, route.id, steps.length]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speedKmh = isSimulating ? 48 : formatSpeedKmh(gps.speedMps);
  const isSpeedExceeded =
    speedLimitKmh !== null && speedKmh > speedLimitKmh;

  useEffect(() => {
    if (
      !voiceEnabled ||
      isSimulating ||
      speedLimitKmh === null ||
      speedKmh <= speedLimitKmh + 7
    ) {
      return;
    }
    const now = Date.now();
    if (now - lastSpeedAlertAtRef.current < 45000) return;
    lastSpeedAlertAtRef.current = now;
    speakPtBrWithGoogleFemale(
      `Atenção: limite de velocidade de ${speedLimitKmh} quilômetros por hora.`,
      preferredVoiceRef.current,
      {queue: true}
    );
  }, [voiceEnabled, isSimulating, speedKmh, speedLimitKmh]);

  return (
    <>
      {/* Top Turn-by-Turn Maneuver Banner */}
      <div className="fixed top-4 left-4 right-4 md:left-4 md:right-auto md:w-[420px] z-40">
        <div className="bg-slate-900/94 backdrop-blur-xl text-white rounded-[22px] shadow-[0_22px_50px_-10px_rgba(2,6,23,0.65)] border border-slate-700/75 overflow-hidden">
          <div className="p-4 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 shadow-lg shadow-sky-500/30 ring-1 ring-white/20 flex items-center justify-center shrink-0">
              <ManeuverIcon
                maneuver={currentStep?.maneuver}
                className="w-8 h-8 text-white"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-2xl font-bold font-mono-tabular tracking-tight text-sky-300">
                {formatDistance(distToManeuver)}
              </div>
              <p className="text-sm md:text-base font-semibold text-white leading-snug line-clamp-2 mt-0.5">
                {currentStep?.instruction || 'Siga pela rota indicada'}
              </p>
            </div>
          </div>

          {nextStep && (
            <div className="px-4 py-2.5 bg-slate-800/80 border-t border-slate-700/60 flex items-center gap-2.5 text-xs text-slate-300">
              <span className="font-semibold text-slate-400 shrink-0">
                Depois:
              </span>
              <ManeuverIcon
                maneuver={nextStep.maneuver}
                className="w-4 h-4 text-sky-400 shrink-0"
              />
              <span className="truncate">{nextStep.instruction}</span>
            </div>
          )}

          {/* Step Preview & Audio Controls */}
          <div className="px-3 py-2 bg-slate-950/60 border-t border-slate-800/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onStepChange(Math.max(0, currentStepIndex - 1))}
                disabled={currentStepIndex === 0}
                aria-label="Etapa anterior"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-tabular text-slate-400 px-1.5 whitespace-nowrap">
                {currentStepIndex + 1} / {Math.max(1, steps.length)}
              </span>
              <button
                type="button"
                onClick={() =>
                  onStepChange(Math.min(steps.length - 1, currentStepIndex + 1))
                }
                disabled={currentStepIndex >= steps.length - 1}
                aria-label="Próxima etapa"
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 disabled:opacity-35 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSimulation}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                  isSimulating
                    ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/25'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isSimulating ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Simular</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleVoice}
                aria-label={voiceEnabled ? 'Silenciar voz' : 'Ativar voz'}
                title={voiceEnabled ? 'Silenciar voz' : 'Ativar voz'}
                className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl transition-colors ${
                  voiceEnabled
                    ? 'bg-slate-800 text-sky-400 hover:bg-slate-700'
                    : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Live Cockpit Telemetry Bar */}
      <div className="fixed bottom-4 left-4 right-4 md:right-auto md:w-[420px] z-40">
        <div className="cartographic-glass rounded-[22px] p-3.5 flex items-center justify-between gap-3">
          {/* Speedometer & Speed Limit Sign */}
          <div className="flex items-center gap-2.5 pr-3 border-r border-slate-200/80 dark:border-slate-800 shrink-0">
            {speedLimitKmh !== null && (
              <SpeedLimitSign
                limitKmh={speedLimitKmh}
                isExceeded={isSpeedExceeded}
                size="sm"
              />
            )}
            <div className="flex items-baseline gap-1">
              <span
                className={`text-2xl font-bold font-mono-tabular ${
                  isSpeedExceeded
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {speedKmh}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                km/h
              </span>
            </div>
          </div>

          {/* Remaining ETA / Duration / Distance */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              <span>{formatDuration(remainingDurationMillis)}</span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span className="text-slate-900 dark:text-white">
                {formatDistance(remainingDistanceMeters)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              <span className="tabular-nums">
                Chegada {formatEtaClock(remainingDurationMillis)}
              </span>
              {destination?.label && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{destination.label}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onStopNavigation}
            className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-600 text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-md shadow-rose-600/20 transition-all"
          >
            <X className="w-4 h-4" />
            <span>Encerrar</span>
          </button>
        </div>
      </div>
    </>
  );
}
