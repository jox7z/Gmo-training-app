import { useMemo, useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Image,
  ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Avatar } from '@/components/Avatar';
import { SaveWorkoutForm } from '@/components/workout/SaveWorkoutForm';
import { WorkoutShareCard } from '@/components/social/WorkoutShareCard';
import { Icon } from '@/components/Icon';
import { colors, radius, spacing } from '@/theme/tokens';
import { useAppStore } from '@/store/app';
import { useWorkoutsStore, Workout } from '@/store/workouts';
import {
  usePublishManualPost,
  usePublishPR,
  usePublishStreak,
} from '@/lib/queries/feed';
import { uploadPostPhoto } from '@/lib/storage/photos';
import { publishErrorMessage } from '@/lib/publishError';
import { EXERCISES } from '@/data/exercises';
import { useToast } from '@/components/ui/Toast';
import { buildWorkoutPostMetadata } from '@/lib/workoutPostMetadata';
import { fromDisplay } from '@/lib/units';

type Mode = 'manual' | 'workout' | 'pr' | 'streak';
const MAX_CAPTION = 500;
const STREAM_SCROLL_CONTENT = {
  width: '100%' as const,
  maxWidth: 600,
  alignSelf: 'center' as const,
  paddingHorizontal: spacing.lg,
  paddingBottom: spacing['3xl'],
};
const STREAM_FULL_BLEED = { marginHorizontal: -spacing.lg };

const THIRTY_DAYS_MS = 30 * 24 * 3600 * 1000;

function last30Days(history: Workout[]): Workout[] {
  const now = Date.now();
  return history
    .filter((w) => {
      const t = new Date(w.endedAt ?? w.startedAt).getTime();
      return t >= now - THIRTY_DAYS_MS && t <= now;
    })
    .sort(
      (a, b) =>
        new Date(b.endedAt ?? b.startedAt).getTime() -
        new Date(a.endedAt ?? a.startedAt).getTime(),
    );
}

export default function PublishModal() {
  const router = useRouter();
  const toast = useToast();
  const params = useLocalSearchParams<{ mode?: string; workoutId?: string }>();
  const mode: Mode =
    params.mode === 'workout' ? 'workout'
    : params.mode === 'pr' ? 'pr'
    : params.mode === 'streak' ? 'streak'
    : 'manual';

  const profile = useAppStore((s) => s.profile);
  const streakWeeks = useAppStore((s) => s.streakWeeks);
  const history = useWorkoutsStore((s) => s.history);

  const recentWorkouts = useMemo(
    () => last30Days(history).filter((workout) => !workout.isPublished),
    [history],
  );

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const title =
    mode === 'workout' ? 'Guardar entreno'
    : mode === 'pr' ? 'Publicar PR'
    : mode === 'streak' ? 'Compartir racha'
    : 'Nueva publicación';

  const handleSuccess = (msg: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    toast.show({ message: msg, tone: 'success' });
    close();
  };
  const handleError = (msg: string) => toast.show({ message: msg, tone: 'danger' });

  return (
    <SafeAreaView
      edges={mode === 'workout' ? ['top', 'left', 'right'] : undefined}
      style={{ flex: 1, backgroundColor: colors.bg.base }}
    >
      <StatusBar style="light" />
      <Header title={title} onClose={close} />

      {/* El formulario ya gestiona teclado y margen inferior. */}
      {mode === 'workout' && (
        <WorkoutComposer
          recentWorkouts={recentWorkouts}
          defaultWorkoutId={params.workoutId ?? recentWorkouts[0]?.id ?? null}
          userId={profile?.id ?? null}
          onSuccess={handleSuccess}
          onClose={close}
        />
      )}

      <KeyboardAvoidingView
        style={mode === 'workout' ? { display: 'none' } : { flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {mode === 'manual' && (
          <ManualComposer
            profileDisplayName={profile?.displayName ?? 'Atleta'}
            avatarUrl={profile?.avatarUrl}
            onSuccess={handleSuccess}
            onError={handleError}
            userId={profile?.id ?? null}
          />
        )}
        {mode === 'pr' && (
          <PrComposer
            userId={profile?.id ?? null}
            onSuccess={handleSuccess}
            onError={handleError}
          />
        )}
        {mode === 'streak' && (
          <StreakComposer
            streakWeeks={streakWeeks}
            onSuccess={handleSuccess}
            onError={handleError}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <ScreenHeader
      title={title}
      backIcon="close"
      backAccessibilityLabel="Cerrar publicación"
      onBack={onClose}
      border
    />
  );
}

// =====================================================
// MANUAL
// =====================================================
function ManualComposer({
  profileDisplayName,
  avatarUrl,
  userId,
  onSuccess,
  onError,
}: {
  profileDisplayName: string;
  avatarUrl?: string;
  userId: string | null;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [caption, setCaption] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const publish = usePublishManualPost();

  const remaining = MAX_CAPTION - caption.length;
  const overLimit = remaining < 0;
  const canPublish = !!caption.trim() && !overLimit && !uploading && !publish.isPending;

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      onError('Necesitamos permiso para acceder a tus fotos.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
      allowsEditing: false,
    });
    if (res.canceled || !res.assets?.[0]) return;
    setPhotoUri(res.assets[0].uri);
  };

  const submit = async () => {
    if (!canPublish) return;
    let photoUrl: string | undefined;
    try {
      if (photoUri && userId) {
        setUploading(true);
        photoUrl = await uploadPostPhoto(photoUri);
        setUploading(false);
      }
    } catch (e) {
      setUploading(false);
      onError(publishErrorMessage(e));
      return;
    }
    publish.mutate(
      { caption: caption.trim(), photoUrl },
      {
        onSuccess: () => onSuccess('Publicado'),
        onError: (err) => onError(publishErrorMessage(err)),
      },
    );
  };

  return (
    <ScrollView contentContainerStyle={STREAM_SCROLL_CONTENT}>
      {/* Author preview */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg }}>
        <Avatar uri={avatarUrl} name={profileDisplayName} size={44} />
        <View>
          <Text weight="bold">{profileDisplayName}</Text>
          <Text variant="caption" tone="muted">Compartiendo en tu feed</Text>
        </View>
      </View>

      {/* Caption */}
      <View
        style={{
          borderWidth: 1,
          borderColor: overLimit ? colors.danger : colors.border,
          backgroundColor: colors.bg.elevated,
          borderRadius: radius.lg,
          padding: spacing.md,
          minHeight: 160,
        }}
      >
        <TextInput
          value={caption}
          onChangeText={setCaption}
          placeholder="¿Qué lograste hoy?"
          placeholderTextColor={colors.text.muted}
          multiline
          textAlignVertical="top"
          style={{ color: colors.text.primary, fontSize: 16, minHeight: 130 }}
          maxLength={MAX_CAPTION + 100}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 6 }}>
        <Text variant="caption" tone={overLimit ? 'danger' : remaining <= 30 ? 'accent' : 'muted'} numeric>
          {remaining}
        </Text>
      </View>

      {/* Photo */}
      {photoUri ? (
        <View
          style={{
            marginTop: spacing.lg,
            marginHorizontal: -spacing.lg,
            borderRadius: 0,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <Image
            source={{ uri: photoUri }}
            style={{ width: '100%', aspectRatio: 4 / 5 }}
            resizeMode="cover"
          />
          <Pressable
            onPress={() => setPhotoUri(null)}
            style={{
              position: 'absolute',
              top: spacing.sm,
              right: spacing.sm,
              backgroundColor: 'rgba(0,0,0,0.7)',
              paddingHorizontal: spacing.md,
              paddingVertical: 6,
              minWidth: 44,
              minHeight: 44,
              justifyContent: 'center',
              borderRadius: radius.sm,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Icon name="close" size={14} color="#fff" />
            <Text variant="caption" weight="bold" style={{ color: '#fff' }}>Quitar</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={pickPhoto}
          style={({ pressed }) => [
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              padding: spacing.md,
              marginTop: spacing.lg,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              backgroundColor: colors.bg.elevated,
              borderStyle: 'dashed',
            },
            pressed && { opacity: 0.7 },
          ]}
        >
          <Icon name="image" size={18} color={colors.text.primary} />
          <Text weight="semibold">Adjuntar foto</Text>
        </Pressable>
      )}

      <Button
        title={uploading ? 'Subiendo foto…' : 'Publicar'}
        onPress={submit}
        loading={publish.isPending || uploading}
        disabled={!canPublish}
        fullWidth
        style={{ marginTop: spacing.xl }}
      />
    </ScrollView>
  );
}

// =====================================================
// WORKOUT SUMMARY CARD (shared mini-component)
// =====================================================
function WorkoutCard({ workout }: { workout: Workout }) {
  const metadata = useMemo(
    () => buildWorkoutPostMetadata(workout),
    [workout],
  );
  const date = new Date(workout.startedAt).toLocaleString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card padding="lg">
      <WorkoutShareCard
        title={workout.routineName ?? 'Entrenamiento libre'}
        subtitle={date}
        metadata={metadata}
      />
    </Card>
  );
}

// =====================================================
// WORKOUT
// =====================================================
function WorkoutComposer({
  recentWorkouts,
  defaultWorkoutId,
  userId,
  onSuccess,
  onClose,
}: {
  recentWorkouts: Workout[];
  defaultWorkoutId: string | null;
  userId: string | null;
  onSuccess: (msg: string) => void;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState(defaultWorkoutId);
  const [showSelector, setShowSelector] = useState(false);
  const workout = recentWorkouts.find((w) => w.id === selectedId) ?? recentWorkouts[0];

  if (!workout || !userId) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, justifyContent: 'center' }}>
        <Card padding="xl" style={{ alignItems: 'center' }}>
          <Icon name="dumbbell" size={32} color={colors.text.muted} />
          <Text variant="heading" style={{ marginTop: spacing.md }}>
            Nada por publicar
          </Text>
          <Text variant="caption" tone="secondary" style={{ marginTop: spacing.xs, textAlign: 'center' }}>
            No tienes entrenos sin publicar en los últimos 30 días.
          </Text>
          <Button title="Cerrar" variant="secondary" onPress={onClose} style={{ marginTop: spacing.lg }} fullWidth />
        </Card>
      </View>
    );
  }

  const selector =
    recentWorkouts.length > 1 ? (
      <View style={{ gap: spacing.sm }}>
        <Button
          title={showSelector ? 'Ocultar entrenos' : 'Elegir otro entreno'}
          variant="secondary"
          size="sm"
          onPress={() => setShowSelector((value) => !value)}
          style={{ alignSelf: 'flex-start' }}
        />
        {showSelector &&
          recentWorkouts.map((w) => (
            <Pressable
              key={w.id}
              accessibilityRole="button"
              accessibilityState={{ selected: w.id === workout.id }}
              onPress={() => {
                setSelectedId(w.id);
                setShowSelector(false);
              }}
              style={({ pressed }) => ({
                borderRadius: radius.lg,
                borderWidth: 1,
                borderColor: w.id === workout.id ? colors.primary.DEFAULT : colors.border,
                overflow: 'hidden',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <WorkoutCard workout={w} />
            </Pressable>
          ))}
      </View>
    ) : null;

  // La clave reinicia nombre, foto y descripción al cambiar de sesión.
  return (
    <SaveWorkoutForm
      key={workout.id}
      workout={workout}
      userId={userId}
      header={selector}
      onSaved={onSuccess}
    />
  );
}

// =====================================================
// PR
// =====================================================
function PrComposer({
  userId,
  onSuccess,
  onError,
}: {
  userId: string | null;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [caption, setCaption] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const publish = usePublishPR();
  const unit = useAppStore((state) => state.profile?.unit ?? 'kg');

  const weightNum = Number(weight.trim().replace(',', '.'));
  const weightKg = Number.isFinite(weightNum) ? fromDisplay(weightNum, unit) : Number.NaN;
  const repsNum = Number(reps.trim());
  const valid =
    !!exerciseId &&
    !Number.isNaN(weightNum) &&
    weightNum > 0 &&
    weightKg <= 1_000 &&
    Number.isInteger(repsNum) &&
    repsNum > 0 &&
    repsNum <= 999;
  const canPublish = valid && title.trim().length > 0 && !publish.isPending && !uploading;

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { onError('Necesitamos permiso para acceder a tus fotos.'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, allowsEditing: false });
    if (res.canceled || !res.assets?.[0]) return;
    setPhotoUri(res.assets[0].uri);
  };

  const submit = async () => {
    if (!canPublish || !exerciseId) return;
    let photoUrl: string | undefined;
    if (photoUri && userId) {
      try {
        setUploading(true);
        photoUrl = await uploadPostPhoto(photoUri);
      } catch (e) {
        setUploading(false);
        onError(publishErrorMessage(e));
        return;
      } finally {
        setUploading(false);
      }
    }
    publish.mutate(
      { exerciseId, title: title.trim(), weightKg, reps: repsNum, caption: caption.trim() || undefined, photoUrl },
      {
        onSuccess: () => onSuccess('PR publicado'),
        onError: (err) => onError(publishErrorMessage(err)),
      },
    );
  };

  return (
    <ScrollView contentContainerStyle={STREAM_SCROLL_CONTENT}>
      <Card
        variant="stream"
        padding="lg"
        style={{
          ...STREAM_FULL_BLEED,
          marginBottom: spacing.lg,
          borderColor: colors.primary.DEFAULT,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name="trophy" size={20} color={colors.primary.DEFAULT} />
          <Text variant="heading" tone="accent">Tu nuevo PR</Text>
        </View>
        <Text variant="caption" tone="secondary" style={{ marginTop: spacing.xs }}>
          Comparte tu mejor levantamiento con la comunidad.
        </Text>
      </Card>

      <Text variant="label" tone="secondary" style={{ marginBottom: spacing.sm }}>
        Ejercicio
      </Text>
      <View style={{ gap: spacing.xs }}>
        {EXERCISES.filter((e) => e.isCompound).map((e) => {
          const selected = exerciseId === e.id;
          return (
            <Pressable
              key={e.id}
              onPress={() => setExerciseId(e.id)}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: spacing.md,
                  borderRadius: radius.lg,
                  borderWidth: 1,
                  borderColor: selected ? colors.action.DEFAULT : colors.border,
                  backgroundColor: selected ? colors.primary.muted : colors.bg.elevated,
                  gap: spacing.md,
                },
                pressed && { opacity: 0.7 },
              ]}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: radius.full,
                  borderWidth: 2,
                  borderColor: selected ? colors.action.DEFAULT : colors.border,
                  backgroundColor: selected ? colors.action.DEFAULT : 'transparent',
                }}
              />
              <Text weight={selected ? 'bold' : 'regular'} style={{ flex: 1 }}>
                {e.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <Input
          label="Título"
          placeholder="Ej: Nuevo máximo en banca"
          value={title}
          onChangeText={setTitle}
          maxLength={80}
        />
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg }}>
        <Input
          label="Peso"
          placeholder="100"
          keyboardType="numeric"
          value={weight}
          onChangeText={setWeight}
          containerStyle={{ flex: 1 }}
          rightAdornment={<Text tone="muted">{unit}</Text>}
        />
        <Input
          label="Reps"
          placeholder="5"
          keyboardType="numeric"
          value={reps}
          onChangeText={setReps}
          containerStyle={{ flex: 1 }}
        />
      </View>

      <View style={{ marginTop: spacing.lg }}>
        <Text variant="label" tone="secondary" style={{ marginBottom: 6 }}>
          Comentario (opcional)
        </Text>
        <View
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.bg.elevated,
            borderRadius: radius.lg,
            padding: spacing.md,
            minHeight: 80,
          }}
        >
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="Después de meses de bloqueo…"
            placeholderTextColor={colors.text.muted}
            multiline
            textAlignVertical="top"
            style={{ color: colors.text.primary, fontSize: 15, minHeight: 60 }}
            maxLength={MAX_CAPTION}
          />
        </View>
      </View>

      {photoUri ? (
        <View
          style={{
            marginTop: spacing.lg,
            marginHorizontal: -spacing.lg,
            borderRadius: 0,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <Image source={{ uri: photoUri }} style={{ width: '100%', aspectRatio: 4 / 5 }} resizeMode="cover" />
          <Pressable
            onPress={() => setPhotoUri(null)}
            style={{ position: 'absolute', top: spacing.sm, right: spacing.sm, minWidth: 44, minHeight: 44, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.sm, flexDirection: 'row', alignItems: 'center', gap: 4 }}
          >
            <Icon name="close" size={14} color="#fff" />
            <Text variant="caption" weight="bold" style={{ color: '#fff' }}>Quitar</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={pickPhoto}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md, marginTop: spacing.lg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, backgroundColor: colors.bg.elevated, borderStyle: 'dashed' }, pressed && { opacity: 0.7 }]}
        >
          <Icon name="image" size={18} color={colors.text.muted} />
          <Text weight="semibold" tone="secondary">Adjuntar foto (opcional)</Text>
        </Pressable>
      )}

      <Button
        title={uploading ? 'Subiendo foto…' : 'Publicar PR'}
        onPress={submit}
        loading={publish.isPending || uploading}
        disabled={!canPublish}
        fullWidth
        style={{ marginTop: spacing.xl }}
      />
    </ScrollView>
  );
}

// =====================================================
// STREAK
// =====================================================
function StreakComposer({
  streakWeeks,
  onSuccess,
  onError,
}: {
  streakWeeks: number;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [caption, setCaption] = useState('');
  const publish = usePublishStreak();

  const remaining = MAX_CAPTION - caption.length;
  const overLimit = remaining < 0;

  if (streakWeeks < 1) {
    return (
      <View style={{ flex: 1, padding: spacing.lg, justifyContent: 'center' }}>
        <Card padding="xl" style={{ alignItems: 'center' }}>
          <Icon name="fire" size={32} color={colors.text.muted} />
          <Text variant="heading" style={{ marginTop: spacing.md }}>Sin racha activa</Text>
          <Text variant="caption" tone="secondary" style={{ marginTop: spacing.xs, textAlign: 'center' }}>
            Completa tu primera semana de entrenos para iniciar una racha.
          </Text>
        </Card>
      </View>
    );
  }

  const submit = () => {
    if (overLimit || publish.isPending) return;
    publish.mutate(
      { caption: caption.trim() || undefined },
      {
        onSuccess: () => onSuccess('Racha compartida'),
        onError: (err) => onError(publishErrorMessage(err)),
      },
    );
  };

  return (
    <ScrollView contentContainerStyle={STREAM_SCROLL_CONTENT}>
      {/* Streak preview card */}
      <Card
        variant="stream"
        padding="lg"
        style={{ ...STREAM_FULL_BLEED, marginBottom: spacing.lg }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: radius.sm,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.primary.muted,
              borderWidth: 1,
              borderColor: colors.primary.DEFAULT,
            }}
          >
            <Icon name="fire" size={26} color={colors.primary.DEFAULT} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="title" tone="accent" weight="black">
              {streakWeeks} {streakWeeks === 1 ? 'semana' : 'semanas'} seguidas
            </Text>
            <Text variant="caption" tone="secondary" style={{ marginTop: 2 }}>
              ¡Sigue así, no pares!
            </Text>
          </View>
        </View>
      </Card>

      {/* Caption */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
        <Text variant="label" tone="secondary">Mensaje (opcional)</Text>
        <Text variant="caption" tone={overLimit ? 'danger' : remaining <= 30 ? 'accent' : 'muted'} numeric>
          {remaining}
        </Text>
      </View>
      <View
        style={{
          borderWidth: 1,
          borderColor: overLimit ? colors.danger : colors.border,
          backgroundColor: colors.bg.elevated,
          borderRadius: radius.lg,
          padding: spacing.md,
          minHeight: 100,
        }}
      >
        <TextInput
          value={caption}
          onChangeText={setCaption}
          placeholder="Consistencia es la clave…"
          placeholderTextColor={colors.text.muted}
          multiline
          textAlignVertical="top"
          style={{ color: colors.text.primary, fontSize: 15, minHeight: 80 }}
          maxLength={MAX_CAPTION + 50}
        />
      </View>

      <Button
        title="Compartir racha"
        onPress={submit}
        loading={publish.isPending}
        disabled={overLimit || publish.isPending}
        fullWidth
        style={{ marginTop: spacing.xl }}
      />
    </ScrollView>
  );
}
