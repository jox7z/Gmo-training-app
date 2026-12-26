/**
 * SaveWorkoutForm — "Guardar entreno": nombre, foto, descripción y quién lo ve.
 *
 * Se usa al terminar una sesión y al publicar una anterior. La sesión ya está
 * guardada en el teléfono antes de llegar aquí: salir nunca la pierde.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PressableScale } from '@/components/ui/PressableScale';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { WorkoutMetric } from '@/components/workout/WorkoutMetric';
import { isAlreadyPublished, publishErrorMessage } from '@/lib/publishError';
import { useQueryClient } from '@tanstack/react-query';
import { usePublishWorkout } from '@/lib/queries/feed';
import { workoutHistoryKeys } from '@/lib/queries/workouts';
import { ensureWorkoutSynced } from '@/lib/repos/workouts';
import { uploadPostPhoto } from '@/lib/storage/photos';
import { formatDuration, toDisplay } from '@/lib/units';
import { buildWorkoutPostMetadata } from '@/lib/workoutPostMetadata';
import {
  DEFAULT_WORKOUT_VISIBILITY,
  WORKOUT_VISIBILITY_OPTIONS,
  type WorkoutVisibility,
} from '@/lib/workoutVisibility';
import { useAppStore } from '@/store/app';
import { useWorkoutsStore, type Workout } from '@/store/workouts';
import { colors, radius, spacing } from '@/theme/tokens';

const MAX_TITLE = 80;
const MAX_CAPTION = 500;

const SAVE_LABEL: Record<WorkoutVisibility, string> = {
  public: 'Publicar',
  followers: 'Publicar para seguidores',
  private: 'Guardar solo para mí',
};

const SAVED_MESSAGE: Record<WorkoutVisibility, string> = {
  public: 'Entreno publicado',
  followers: 'Entreno publicado para tus seguidores',
  private: 'Entreno guardado solo para ti',
};

interface SaveWorkoutFormProps {
  workout: Workout;
  userId: string;
  /** Contenido encima del nombre, p. ej. el selector de otra sesión. */
  header?: ReactNode;
  onSaved: (message: string) => void;
  /** Sin este botón, la pantalla que lo contiene ya ofrece otra salida. */
  onSkip?: () => void;
}

export function SaveWorkoutForm({ workout, userId, header, onSaved, onSkip }: SaveWorkoutFormProps) {
  const insets = useSafeAreaInsets();
  const unit = useAppStore((s) => s.profile?.unit ?? 'kg');
  const defaultVisibility = useAppStore((s) => s.profile?.defaultWorkoutVisibility);
  const markWorkoutPublished = useWorkoutsStore((s) => s.markWorkoutPublished);
  const publish = usePublishWorkout();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState(() =>
    (workout.routineName ?? 'Entrenamiento libre').slice(0, MAX_TITLE),
  );
  const [caption, setCaption] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<WorkoutVisibility>(
    defaultVisibility ?? DEFAULT_WORKOUT_VISIBILITY,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Solo un fallo al publicar convierte el botón en "Reintentar". */
  const [failed, setFailed] = useState(false);
  const savingRef = useRef(false);
  /** Un reintento no vuelve a subir la misma foto. */
  const uploaded = useRef<{ uri: string; url: string } | null>(null);

  const facts = useMemo(() => buildWorkoutPostMetadata(workout), [workout]);
  const isPublic = visibility === 'public';
  const canSave = title.trim().length > 0 && !saving;
  const option = WORKOUT_VISIBILITY_OPTIONS.find((item) => item.value === visibility);

  const pickPhoto = async () => {
    setFailed(false);
    setError(null);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Necesitamos permiso para acceder a tus fotos.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.6,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.[0]) setPhotoUri(result.assets[0].uri);
    } catch {
      setError('No pudimos abrir tus fotos. Inténtalo de nuevo.');
    }
  };

  const save = async () => {
    if (!canSave || savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    setFailed(false);
    setError(null);
    try {
      await ensureWorkoutSynced(userId, workout);
      void queryClient.invalidateQueries({ queryKey: workoutHistoryKeys.all });
      if (photoUri && uploaded.current?.uri !== photoUri) {
        uploaded.current = { uri: photoUri, url: await uploadPostPhoto(photoUri) };
      }
      await publish.mutateAsync({
        workoutId: workout.id,
        title: title.trim(),
        caption: caption.trim() || undefined,
        photoUrl: photoUri ? uploaded.current?.url : undefined,
        visibility,
      });
      markWorkoutPublished(workout.id, visibility);
      onSaved(SAVED_MESSAGE[visibility]);
    } catch (e) {
      if (isAlreadyPublished(e)) {
        markWorkoutPublished(workout.id);
        onSaved('Este entreno ya estaba publicado');
        return;
      }
      console.warn('[Workouts] No se pudo publicar.', e);
      setFailed(true);
      setError(`${publishErrorMessage(e)} Tu entreno sigue guardado en este teléfono.`);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {header}

        <Input
          label="Nombre"
          value={title}
          onChangeText={setTitle}
          maxLength={MAX_TITLE}
          editable={!saving}
          returnKeyType="done"
          selectTextOnFocus
          error={title.trim() ? undefined : 'Ponle un nombre a tu entreno.'}
        />

        <View style={styles.facts}>
          <WorkoutMetric label="Tiempo" value={formatDuration(facts.durationSeconds ?? 0)} compact />
          <WorkoutMetric label="Series" value={facts.workingSetCount ?? 0} compact />
          {facts.volumeKg ? (
            <WorkoutMetric
              label="Trabajo"
              value={Math.round(toDisplay(facts.volumeKg, unit)).toLocaleString('es-ES')}
              unit={`${unit}·rep`}
              compact
            />
          ) : null}
        </View>

        <Input
          label="Descripción"
          placeholder="¿Cómo te fue?"
          value={caption}
          onChangeText={setCaption}
          maxLength={MAX_CAPTION}
          showCounter
          multiline
          editable={!saving}
          style={styles.caption}
        />

        <View style={styles.group}>
          <Text variant="label" tone="secondary">
            Quién puede verlo
          </Text>
          <SegmentedControl
            options={WORKOUT_VISIBILITY_OPTIONS}
            value={visibility}
            onValueChange={setVisibility}
            accessibilityLabel="Quién puede ver este entreno"
            disabled={saving || photoUri !== null}
          />
          <Text variant="caption" tone="muted">
            {photoUri
              ? 'Con foto solo puede ser público. Quítala para cambiarlo.'
              : option?.description}
          </Text>
        </View>

        {photoUri ? (
          <View>
            <Image
              source={{ uri: photoUri }}
              style={styles.photo}
              resizeMode="cover"
              accessibilityLabel="Foto del entreno"
            />
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Quitar foto"
              disabled={saving}
              onPress={() => setPhotoUri(null)}
              style={styles.removePhoto}
            >
              <Icon name="close" size={18} color={colors.text.primary} />
            </PressableScale>
          </View>
        ) : isPublic ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Añadir foto"
            disabled={saving}
            onPress={() => void pickPhoto()}
            style={styles.addPhoto}
          >
            <Icon name="image" size={20} color={colors.text.secondary} />
            <Text weight="semibold">Añadir foto</Text>
          </PressableScale>
        ) : null}
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: insets.bottom + spacing.md }]}>
        {error ? (
          <Text tone="danger" accessibilityRole="alert" accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
        <Button
          title={failed ? 'Reintentar' : SAVE_LABEL[visibility]}
          size="lg"
          onPress={() => void save()}
          loading={saving}
          disabled={!canSave}
          fullWidth
        />
        {onSkip ? (
          <Button
            title="Ahora no"
            variant="ghost"
            onPress={onSkip}
            disabled={saving}
            fullWidth
          />
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.xl,
  },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xl, rowGap: spacing.sm },
  caption: { minHeight: 88 },
  group: { gap: spacing.sm },
  photo: { width: '100%', aspectRatio: 4 / 5 },
  removePhoto: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.bg.overlay,
  },
  addPhoto: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.lg,
  },
  actions: {
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
