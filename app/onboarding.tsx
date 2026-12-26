import { useEffect, useState, useMemo } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Icon, IconName } from '@/components/Icon';
import { GmoCharacter } from '@/components/GmoCharacter';
import { gmoLine } from '@/lib/gmoScenes';
import { colors, spacing, radius } from '@/theme/tokens';
import { useAppStore, Goal, Level, Unit, Sex, LOCAL_USER_ID } from '@/store/app';
import { isSupabaseConfigured } from '@/lib/supabase';
import { completeSignup, getCurrentUser, checkUsernameAvailable, AuthError, AuthErrorCode } from '@/lib/auth';
import { updateProfile } from '@/lib/repos/profile';
import { convertBodyWeightInput, parseBodyWeightInput } from '@/lib/units';
import { formatBirthDateInput, parseBirthDate } from '@/lib/birthDate';
import { HEALTH_DATA_CONSENT_TEXT, HEALTH_DATA_CONSENT_VERSION } from '@/lib/legal';
import { isUsernameValid } from '@/lib/passwordPolicy';
import { SessionWeekPlanner } from '@/components/routines/SessionWeekPlanner';
import { famousRoutineOptions } from '@/data/routineTemplates';
import { spreadWeekdays, weekdaysShort } from '@/lib/weeklyPlan';
import type { RoutineDay } from '@/store/routines';
import { useStoreRoutine } from '@/lib/useStoreRoutine';
import { DEFAULT_WORKOUT_VISIBILITY } from '@/lib/workoutVisibility';

const STEPS = ['welcome', 'profile', 'level', 'goal', 'frequency', 'routine', 'schedule', 'final'] as const;
type Step = (typeof STEPS)[number];

const GOAL_OPTIONS: {
  value: Goal;
  label: string;
  description: string;
  icon: IconName;
  color: string;
}[] = [
  {
    value: 'hypertrophy',
    label: 'Hipertrofia',
    description: 'Ganar masa muscular y tamaño.',
    icon: 'muscle',
    color: colors.primary.DEFAULT,
  },
  {
    value: 'strength',
    label: 'Fuerza',
    description: 'Levantar más peso y mejorar fuerza.',
    icon: 'lightning',
    color: colors.primary.DEFAULT,
  },
  {
    value: 'fat_loss',
    label: 'Pérdida de grasa',
    description: 'Reducir grasa sin dejar de entrenar.',
    icon: 'fire',
    color: colors.primary.DEFAULT,
  },
  {
    value: 'general',
    label: 'Salud general',
    description: 'Mantenerme activo y en forma.',
    icon: 'target',
    color: colors.primary.DEFAULT,
  },
];

export default function Onboarding() {
  const router = useRouter();
  const storeRoutine = useStoreRoutine();
  const setProfile = useAppStore((s) => s.setProfile);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const setProfileComplete = useAppStore((s) => s.setProfileComplete);

  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameCheck, setUsernameCheck] = useState<
    { state: 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error'; message?: string }
  >({ state: 'idle' });
  const [weight, setWeight] = useState('75');
  const [height, setHeight] = useState('175');
  const [sex, setSex] = useState<Sex>('male');
  const [unit, setUnit] = useState<Unit>('kg');
  const [birthDate, setBirthDate] = useState('');
  const [healthConsent, setHealthConsent] = useState(false);
  const birth = parseBirthDate(birthDate);
  const [level, setLevel] = useState<Level>('intermediate');
  const [goals, setGoals] = useState<Goal[]>(['hypertrophy']);
  const [days, setDays] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usernameOverride, setUsernameOverride] = useState<string | null>(null);

  // Estables: ids generados una sola vez, no se remontan las tarjetas.
  const options = useMemo(() => famousRoutineOptions(), []);
  const [selectedRoutineIdx, setSelectedRoutineIdx] = useState(0);
  // Días marcados a mano; `null` = el reparto propuesto para su frecuencia.
  const [plannedDays, setPlannedDays] = useState<RoutineDay[] | null>(null);
  const chosenOption = options[selectedRoutineIdx] ?? options[0];
  const chosenDays = plannedDays ?? spreadWeekdays(chosenOption.routine.days, days);
  const plannedCount = chosenDays.reduce((total, day) => total + (day.weekdays?.length ?? 0), 0);
  // Opción de rutina personalizada (no crea rutina aquí, navega al editor).
  const [customSelected, setCustomSelected] = useState(false);
  // Reset selection a 0 cuando options cambia (aunque options es estable, por defensa).
  useEffect(() => { setSelectedRoutineIdx(0); setCustomSelected(false); }, [options]);

  // Validación debounced de username contra la RPC. Solo dispara el RPC
  // cuando el formato local ya es válido — evita pedir al backend que
  // valide cadenas obviamente malas.
  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      setUsernameCheck({ state: 'idle' });
      return;
    }
    if (!isUsernameValid(trimmed)) {
      setUsernameCheck({ state: 'invalid', message: 'Solo minúsculas, números o _ (3-20)' });
      return;
    }
    setUsernameCheck({ state: 'checking' });
    const handle = setTimeout(async () => {
      try {
        const ok = await checkUsernameAvailable(trimmed);
        setUsernameCheck(ok ? { state: 'available' } : { state: 'taken', message: 'Ese username ya está tomado.' });
      } catch (e) {
        setUsernameCheck({
          state: 'error',
          message: e instanceof AuthError ? e.message : 'No pudimos validar el username.',
        });
      }
    }, 400);
    return () => clearTimeout(handle);
  }, [username]);

  useEffect(() => { setUsernameOverride(null); }, [username]);

  const changeUnit = (nextUnit: Unit) => {
    setWeight((current) => convertBodyWeightInput(current, unit, nextUnit));
    setUnit(nextUnit);
  };

  const toggleGoal = (g: Goal) =>
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));

  const idx = STEPS.indexOf(step);
  // Con rutina personalizada los días se marcan en el constructor.
  const go = (delta: 1 | -1) => {
    const target = STEPS[Math.min(STEPS.length - 1, Math.max(0, idx + delta))];
    setStep(target === 'schedule' && customSelected ? STEPS[idx + delta * 2] : target);
  };
  const next = () => go(1);
  const back = () => go(-1);

  const finish = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const authUser = await getCurrentUser();
      const userId = authUser?.id ?? LOCAL_USER_ID;
      const userEmail = authUser?.email ?? '';

      // Prioridad: override (lo que el usuario escribió en el step final tras
      // un USERNAME_TAKEN) > lo capturado en el step profile > fallback derivado
      // del nombre. El último 'gmo_athlete' es solo defensa de último recurso.
      const typed = username.trim().toLowerCase() || name.trim().toLowerCase().replace(/\s+/g, '_');
      const finalUsername = (usernameOverride ?? typed) || 'gmo_athlete';

      const profileData = {
        id: userId,
        email: userEmail,
        username: finalUsername,
        displayName: name.trim() || 'Atleta',
        fullName: '',
        bio: '',
        location: '',
        country: '',
        followers: 0,
        following: 0,
        sex,
        weightKg: parseBodyWeightInput(weight, unit) ?? 75,
        heightCm: parseFloat(height) || 175,
        unit,
        defaultWorkoutVisibility: DEFAULT_WORKOUT_VISIBILITY,
        level,
        goals,
        weeklyGoalDays: days,
        rankPoints: 0,
        currentRank: 'rookie' as const,
      };

      // Push to backend FIRST. Solo si el backend acepta el perfil, mutamos
      // el store local. Evita dejar el store con un username/datos que el
      // servidor rechazó (regresión del Round 3, ver historial del MD).
      if (isSupabaseConfigured && userId !== LOCAL_USER_ID) {
        if (birth.state !== 'valid' || !healthConsent) {
          setError('Vuelve a tus datos y completa la fecha de nacimiento y el consentimiento.');
          return;
        }
        try {
          await completeSignup({
            username: finalUsername,
            displayName: profileData.displayName,
            weightKg: profileData.weightKg,
            heightCm: profileData.heightCm,
            unit: profileData.unit,
            level: profileData.level,
            goals: profileData.goals,
            weeklyGoalDays: profileData.weeklyGoalDays,
            birthDate: birth.iso,
            healthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION,
          });
          // Sincroniza los campos públicos restantes después del RPC.
          await updateProfile(profileData);
        } catch (e) {
          if (e instanceof AuthError && e.code === AuthErrorCode.USERNAME_TAKEN) {
            setError('Ese username ya está tomado. Elige otro.');
            setUsernameOverride(usernameOverride ?? finalUsername);
          } else {
            setError(e instanceof AuthError ? e.message : 'No pudimos guardar tu perfil. Inténtalo de nuevo.');
          }
          return;
        }
      }

      await setProfile(profileData);

      if (customSelected) {
        // Rutina personalizada: completar onboarding ANTES de navegar. El gate
        // de `app/_layout.tsx` (CASE 3) rebota cualquier ruta a /onboarding
        // mientras profileComplete sea false, así que el builder nunca podría
        // montarse si dejáramos que fuera él quien completa el onboarding.
        await completeOnboarding();
        setProfileComplete(true);
        router.replace({
          pathname: '/routine/builder',
          params: { daysPerWeek: String(days), goalsJson: JSON.stringify(goals) },
        });
      } else {
        // Plantilla famosa seleccionada: crear rutina y navegar a tabs.
        storeRoutine({ ...chosenOption.routine, days: chosenDays });
        await completeOnboarding();
        setProfileComplete(true);
        router.replace('/(tabs)');
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Reglas para avanzar desde el step `profile`: necesitamos nombre con
  // al menos 2 chars y un username verificado como disponible por el RPC.
  // Con backend, también fecha de nacimiento válida y consentimiento explícito.
  // El step `goal` es multi-selección: exigimos al menos 1 objetivo.
  // Los demás steps no necesitan gate — los inputs tienen defaults válidos.
  const canAdvance =
    step === 'profile'
      ? name.trim().length >= 2 &&
        usernameCheck.state === 'available' &&
        (!isSupabaseConfigured || (birth.state === 'valid' && healthConsent))
      : step === 'goal'
      ? goals.length >= 1
      : true;

  return (
    <Screen scroll={false} padded={false}>
      <LinearGradient
        colors={[colors.primary.muted, 'transparent']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 320 }}
      />
      <ScrollView key={step} contentContainerStyle={{ padding: spacing.xl, paddingBottom: 120 }}>
        <View style={{ height: 8, flexDirection: 'row', gap: 6, marginBottom: spacing['2xl'] }}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 4,
                borderRadius: radius.sm,
                backgroundColor: i <= idx ? colors.primary.DEFAULT : colors.bg.card,
              }}
            />
          ))}
        </View>

        {step === 'welcome' && (
          <View>
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel={`GMO dice: ${gmoLine('onboardingWelcome', 0)}`}
              style={{ alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg }}
            >
              <GmoCharacter scene="hello" gains={0} size={160} />
              <Text weight="semibold" tone="secondary" style={{ textAlign: 'center' }}>
                {gmoLine('onboardingWelcome', 0)}
              </Text>
            </View>
            <Text variant="display" tone="brand">GMO</Text>
            <Text variant="title" style={{ marginTop: 4 }}>Entrena. Compite. Evoluciona.</Text>
            <Text variant="body" tone="secondary" style={{ marginTop: spacing.md }}>
              La app que convierte tu disciplina en progreso medible. Rachas, rangos y logros que celebran tu constancia.
            </Text>
            <View style={{ marginTop: spacing['3xl'], gap: spacing.md }}>
              <FeatureRow icon="fire" color={colors.primary.DEFAULT} title="Rachas que motivan" desc="Visualiza tu constancia semana a semana." />
              <FeatureRow icon="trophy" color={colors.primary.DEFAULT} title="Sistema Ranked" desc="Sube de rango por consistencia, no por ego." />
              <FeatureRow icon="medal" color={colors.primary.DEFAULT} title="Logros desbloqueables" desc="Gana medallas por cada hito de tu entrenamiento." />
            </View>
          </View>
        )}

        {step === 'profile' && (
          <Section title="Cuéntanos sobre ti" subtitle="Personalizamos tu experiencia">
            <Input
              label="Tu nombre"
              placeholder="Ej: Adrián"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
            />
            <Input
              label="Username"
              placeholder="adrian_lifts"
              value={username}
              onChangeText={(v) => setUsername(v.toLowerCase())}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              containerStyle={{ marginTop: spacing.md }}
              hint={
                usernameCheck.state === 'idle' ? '3-20 caracteres · letras, números o _' :
                usernameCheck.state === 'checking' ? 'Verificando…' :
                usernameCheck.state === 'available' ? 'Disponible' :
                undefined
              }
              error={
                usernameCheck.state === 'invalid' || usernameCheck.state === 'taken' || usernameCheck.state === 'error'
                  ? usernameCheck.message
                  : undefined
              }
            />
            {isSupabaseConfigured && (
              <Input
                label="Fecha de nacimiento"
                required
                placeholder="DD/MM/AAAA"
                keyboardType="number-pad"
                value={birthDate}
                onChangeText={(v) => setBirthDate(formatBirthDateInput(v))}
                maxLength={10}
                containerStyle={{ marginTop: spacing.md }}
                hint="Debes ser mayor de edad. No se muestra en tu perfil."
                error={'message' in birth ? birth.message : undefined}
              />
            )}
            {/* La unidad va antes del peso: cambiarla convierte el número visible. */}
            <Text variant="label" tone="secondary" style={{ marginTop: spacing.lg, marginBottom: 6 }}>
              Unidad de peso
            </Text>
            <SegmentedToggle
              options={[{ value: 'kg', label: 'KG' }, { value: 'lb', label: 'LB' }]}
              value={unit}
              onChange={(v) => changeUnit(v as Unit)}
            />
            <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.md }}>
              <Input
                label="Peso"
                placeholder="75"
                keyboardType="numeric"
                value={weight}
                onChangeText={setWeight}
                containerStyle={{ flex: 1 }}
                rightAdornment={<Text tone="muted">{unit}</Text>}
              />
              <Input
                label="Altura"
                placeholder="175"
                keyboardType="numeric"
                value={height}
                onChangeText={setHeight}
                containerStyle={{ flex: 1 }}
                rightAdornment={<Text tone="muted">cm</Text>}
              />
            </View>
            <Text variant="label" tone="secondary" style={{ marginTop: spacing.lg, marginBottom: 6 }}>
              Sexo
            </Text>
            <SegmentedToggle
              options={[{ value: 'male', label: 'Hombre' }, { value: 'female', label: 'Mujer' }]}
              value={sex}
              onChange={(v) => setSex(v as Sex)}
            />
            {isSupabaseConfigured && (
              <HealthConsentCheckbox
                checked={healthConsent}
                onToggle={() => setHealthConsent((v) => !v)}
              />
            )}
          </Section>
        )}

        {step === 'level' && (
          <Section title="¿Cuál es tu nivel?" subtitle="Usaremos este dato al crear la estructura">
            <ChoiceCard
              selected={level === 'beginner'}
              onPress={() => setLevel('beginner')}
              icon="seedling"
              iconColor={colors.primary.DEFAULT}
              title="Principiante"
              desc="Menos de 6 meses entrenando o vuelvo después de mucho tiempo."
            />
            <ChoiceCard
              selected={level === 'intermediate'}
              onPress={() => setLevel('intermediate')}
              icon="dumbbell"
              iconColor={colors.primary.DEFAULT}
              title="Intermedio"
              desc="6 meses a 2 años con rutina constante."
            />
            <ChoiceCard
              selected={level === 'advanced'}
              onPress={() => setLevel('advanced')}
              icon="fire"
              iconColor={colors.primary.DEFAULT}
              title="Avanzado"
              desc="Más de 2 años, conozco mi cuerpo y mis pesos."
            />
          </Section>
        )}

        {step === 'goal' && (
          <Section title="¿Cuáles son tus objetivos?" subtitle="Selecciona todos tus objetivos">
            <ChoiceCard multi selected={goals.includes('hypertrophy')} onPress={() => toggleGoal('hypertrophy')} icon="muscle" iconColor={colors.primary.DEFAULT} title="Hipertrofia" desc="Ganar masa muscular y tamaño." />
            <ChoiceCard multi selected={goals.includes('strength')} onPress={() => toggleGoal('strength')} icon="lightning" iconColor={colors.primary.DEFAULT} title="Fuerza" desc="Levantar más peso, ser más fuerte." />
            <ChoiceCard multi selected={goals.includes('fat_loss')} onPress={() => toggleGoal('fat_loss')} icon="fire" iconColor={colors.primary.DEFAULT} title="Pérdida de grasa" desc="Definir y reducir % de grasa." />
            <ChoiceCard multi selected={goals.includes('general')} onPress={() => toggleGoal('general')} icon="target" iconColor={colors.primary.DEFAULT} title="Salud general" desc="Mantenerme activo y en forma." />
            <Text variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
              {goals.length === 0
                ? 'Elige al menos un objetivo para continuar.'
                : 'Cuantos más marques, más equilibradas serán tus recomendaciones de series, reps y descansos.'}
            </Text>
          </Section>
        )}

        {step === 'frequency' && (
          <Section title="¿Cuántos días por semana?" subtitle="Tu meta de racha. Sé realista.">
            <Card variant="section" padding="xl" style={{ alignItems: 'center', marginTop: spacing.lg }}>
              <Text variant="display" tone="accent" numeric>{days}</Text>
              <Text variant="body" tone="secondary">días por semana</Text>
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
                {[2, 3, 4, 5, 6].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => {
                      if (n === days) return;
                      setDays(n);
                      setPlannedDays(null);
                    }}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: radius.sm,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: days === n ? colors.action.DEFAULT : colors.bg.elevated,
                      borderWidth: 1,
                      borderColor: days === n ? colors.action.DEFAULT : colors.border,
                    }}
                  >
                    <Text weight="bold" tone={days === n ? 'ink' : 'primary'}>{n}</Text>
                  </Pressable>
                ))}
              </View>
              <Text variant="caption" tone="muted" style={{ marginTop: spacing.md, textAlign: 'center' }}>
                Sumas +10 puntos por día entrenado y +30 al cumplir tu meta semanal.
              </Text>
            </Card>
          </Section>
        )}

        {step === 'routine' && (
          <Section title="Elige tu rutina" subtitle="Puedes editarla después cuando quieras">
            {options.map((opt, i) => {
              const iconNames = ['trophy', 'dumbbell', 'lightning', 'fire'] as const;
              const selected = !customSelected && selectedRoutineIdx === i;
              return (
                <ChoiceCard
                  key={opt.routine.id}
                  selected={selected}
                  onPress={() => {
                    if (selectedRoutineIdx !== i) setPlannedDays(null);
                    setSelectedRoutineIdx(i);
                    setCustomSelected(false);
                  }}
                  icon={iconNames[i % 4]}
                  iconColor={colors.primary.DEFAULT}
                  title={opt.label}
                  desc={opt.summary}
                />
              );
            })}
            {/* Tarjeta de rutina personalizada */}
            <ChoiceCard
              selected={customSelected}
              onPress={() => setCustomSelected(true)}
              icon="plus"
              iconColor={colors.primary.DEFAULT}
              title="Personalizada"
              desc="Créala desde cero a tu gusto"
            />
          </Section>
        )}

        {step === 'schedule' && (
          <Section title="¿Qué días?" subtitle="Marca uno o varios días por sesión">
            <SessionWeekPlanner days={chosenDays} onChange={setPlannedDays} />
            <Text tone="secondary" style={{ marginTop: spacing.lg }}>
              {plannedCount === 0
                ? 'Sin días marcados se alternan en orden.'
                : `${plannedCount} ${plannedCount === 1 ? 'día marcado' : 'días marcados'}. Tu meta es de ${days}.`}
            </Text>
          </Section>
        )}

        {step === 'final' && (
          <Section title="¡Todo listo!" subtitle="Tu primer paso comienza ahora.">
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel={`GMO dice: ${gmoLine('onboardingFinal', 0)}`}
              style={{ alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg }}
            >
              <GmoCharacter scene="end" gains={0} size={120} />
              <Text weight="semibold" tone="secondary" style={{ textAlign: 'center' }}>
                {gmoLine('onboardingFinal', 0)}
              </Text>
            </View>
            <Card
              variant="section"
              padding="xl"
              style={{ marginTop: spacing.lg, borderColor: colors.primary.DEFAULT }}
            >
              <Text variant="heading" tone="brand">Tu plan</Text>
              <Text variant="body" tone="secondary" style={{ marginTop: spacing.sm }}>
                Empezarás en rango <Text tone="accent" weight="bold">Rookie</Text> con meta de{' '}
                <Text weight="bold">{days} días/semana</Text>.
              </Text>
              <Text variant="caption" tone="muted" style={{ marginTop: spacing.md }}>
                Objetivos:{' '}
                <Text weight="bold">
                  {goals
                    .map((g) => GOAL_OPTIONS.find((option) => option.value === g)?.label)
                    .filter(Boolean)
                    .join(' + ')}
                </Text>
              </Text>
            </Card>
            <Card variant="section" padding="lg" style={{ marginTop: spacing.md }}>
              <Text variant="label" tone="muted">Rutina seleccionada</Text>
              {customSelected ? (
                <>
                  <Text variant="heading" style={{ marginTop: 4 }}>Personalizada</Text>
                  <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                    Montarás tus sesiones y marcarás sus días en el siguiente paso.
                  </Text>
                </>
              ) : (
                <>
                  <Text variant="heading" style={{ marginTop: 4 }}>
                    {chosenOption.label}
                  </Text>
                  <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
                    {chosenDays
                      .map((day) => (day.weekdays ? `${day.name} ${weekdaysShort(day)}` : day.name))
                      .join(' · ')}
                  </Text>
                </>
              )}
            </Card>
            {usernameOverride !== null && (
              <Input
                label="Username"
                value={usernameOverride}
                onChangeText={setUsernameOverride}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                containerStyle={{ marginTop: spacing.md }}
              />
            )}
            {error && (
              <Card
                variant="outlined"
                padding="md"
                style={{ marginTop: spacing.md, borderColor: colors.danger }}
              >
                <Text variant="caption" style={{ color: colors.danger }}>{error}</Text>
              </Card>
            )}
          </Section>
        )}
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: spacing.lg,
          backgroundColor: colors.bg.base,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          flexDirection: 'row',
          gap: spacing.md,
        }}
      >
        {idx > 0 && <Button title="Atrás" variant="ghost" onPress={back} disabled={submitting} />}
        {step !== 'final' ? (
          <Button title="Continuar" onPress={next} disabled={!canAdvance} fullWidth style={{ flex: 1 }} />
        ) : (
          <Button
            title="Comenzar"
            variant="primary"
            onPress={finish}
            loading={submitting}
            disabled={submitting}
            fullWidth
            style={{ flex: 1 }}
          />
        )}
      </View>
    </Screen>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View>
      <Text variant="title">{title}</Text>
      {subtitle && (
        <Text variant="body" tone="secondary" style={{ marginTop: 4 }}>
          {subtitle}
        </Text>
      )}
      <View style={{ marginTop: spacing.xl }}>{children}</View>
    </View>
  );
}

function FeatureRow({ icon, color, title, desc }: { icon: IconName; color: string; title: string; desc: string }) {
  return (
    <Card padding="md" style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: radius.sm,
          backgroundColor: color + '22',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={24} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="heading">{title}</Text>
        <Text variant="caption" tone="secondary">{desc}</Text>
      </View>
    </Card>
  );
}

function ChoiceCard({
  selected,
  onPress,
  icon,
  iconColor,
  title,
  desc,
  badge,
  multi = false,
}: {
  selected: boolean;
  onPress: () => void;
  icon: IconName;
  iconColor: string;
  title: string;
  desc: string;
  badge?: string;
  multi?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityLabel={`${title}. ${desc}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{ marginBottom: spacing.md }}
    >
      <Card
        variant={selected ? 'glow' : 'default'}
        padding="lg"
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
      >
        <View
          style={{
            width: 44,
            height: 44,
            borderRadius: radius.sm,
            backgroundColor: iconColor + '22',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={icon} size={24} color={iconColor} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Text variant="heading">{title}</Text>
            {badge && (
              <View
                style={{
                  backgroundColor: colors.primary.muted,
                  borderRadius: radius.sm,
                  paddingHorizontal: 6,
                  paddingVertical: 1,
                }}
              >
                <Text
                  variant="caption"
                  weight="bold"
                  style={{ color: colors.primary.DEFAULT, fontSize: 9 }}
                >
                  {badge.toUpperCase()}
                </Text>
              </View>
            )}
          </View>
          <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>{desc}</Text>
        </View>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: multi ? 6 : 11,
            borderWidth: 2,
            alignItems: 'center',
            justifyContent: 'center',
            borderColor: selected ? colors.action.DEFAULT : colors.border,
            backgroundColor: selected ? colors.action.DEFAULT : 'transparent',
          }}
        >
          {multi && selected && <Icon name="check" size={14} color={colors.ink} />}
        </View>
      </Card>
    </Pressable>
  );
}

function HealthConsentCheckbox({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={HEALTH_DATA_CONSENT_TEXT}
      onPress={onToggle}
      pressScale={0.98}
      haptic={false}
      style={{
        minHeight: 44,
        marginTop: spacing.xl,
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: spacing.md,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.sm,
          borderWidth: 2,
          alignItems: 'center',
          justifyContent: 'center',
          borderColor: checked ? colors.action.DEFAULT : colors.border,
          backgroundColor: checked ? colors.action.DEFAULT : 'transparent',
        }}
      >
        {checked && <Icon name="check" size={14} color={colors.ink} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="caption" tone="secondary" style={{ lineHeight: 18 }}>
          {HEALTH_DATA_CONSENT_TEXT}
        </Text>
        {!checked && (
          <Text variant="caption" tone="muted" style={{ marginTop: spacing.xs }}>
            Es necesario para crear tu cuenta.
          </Text>
        )}
      </View>
    </PressableScale>
  );
}

function GoalChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      pressScale={0.97}
      haptic={false}
      style={{
        minHeight: 44,
        paddingHorizontal: spacing.md,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: selected ? colors.action.DEFAULT : colors.border,
        backgroundColor: selected ? colors.primary.muted : colors.bg.elevated,
      }}
    >
      <Text
        variant="caption"
        weight="bold"
        style={{ color: selected ? colors.primary.DEFAULT : colors.text.secondary }}
      >
        {selected ? '✓ ' : ''}
        {label}
      </Text>
    </PressableScale>
  );
}

function SegmentedToggle({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.bg.elevated,
        borderRadius: radius.lg,
        padding: 4,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={{
              flex: 1,
              paddingVertical: 10,
              alignItems: 'center',
              borderRadius: radius.md,
              backgroundColor: active ? colors.action.DEFAULT : 'transparent',
            }}
          >
            <Text weight="bold" tone={active ? 'ink' : 'secondary'}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
