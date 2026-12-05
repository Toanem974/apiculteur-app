import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Loader2, LocateFixed, MapPin, Pencil, Plus, Route, Trash2 } from 'lucide-react';
import type { HiveTranshumance } from 'shared-schemas';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  useApiaries,
  useCreateHiveTranshumance,
  useDeleteHiveTranshumance,
  useHiveTranshumances,
  useUpdateHiveTranshumance,
} from '@/api/hooks';
import { useDateFormat } from '@/hooks/use-date-format';
const TranshumanceMap = lazy(() =>
  import('./transhumance-map').then(m => ({ default: m.TranshumanceMap })),
);
const TranshumancePickerMap = lazy(() =>
  import('./transhumance-map').then(m => ({
    default: m.TranshumancePickerMap,
  })),
);
const googleMapsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps?q=${lat},${lng}`;

const NO_APIARY = 'none';

type Position = { lat: number; lng: number };

type FormState = {
  apiaryId: string;
  name: string;
  position: Position | null;
  arrivedAt: string;
  departedAt: string;
  notes: string;
};

const toInputDate = (value: string | Date) => {
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const toIso = (inputDate: string) => new Date(`${inputDate}T12:00:00`).toISOString();

const emptyForm = (): FormState => ({
  apiaryId: NO_APIARY,
  name: '',
  position: null,
  arrivedAt: toInputDate(new Date()),
  departedAt: '',
  notes: '',
});

const formFromItem = (item: HiveTranshumance): FormState => ({
  apiaryId: item.apiaryId ?? NO_APIARY,
  name: item.locationName,
  position: { lat: item.latitude, lng: item.longitude },
  arrivedAt: toInputDate(item.arrivedAt),
  departedAt: item.departedAt ? toInputDate(item.departedAt) : '',
  notes: item.notes ?? '',
});

type TranshumanceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hiveId: string;
  apiaryId?: string;
  editing: HiveTranshumance | null;
};

const TranshumanceDialog = ({
  open,
  onOpenChange,
  hiveId,
  apiaryId,
  editing,
}: TranshumanceDialogProps) => {
  const { t } = useTranslation('hive');
  const { data: apiaries } = useApiaries();
  const createMutation = useCreateHiveTranshumance(hiveId, apiaryId);
  const updateMutation = useUpdateHiveTranshumance(hiveId, apiaryId);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const saving = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      setForm(editing ? formFromItem(editing) : emptyForm());
      setError(null);
    }
  }, [open, editing]);

  const patch = (changes: Partial<FormState>) =>
    setForm(prev => ({ ...prev, ...changes }));

  const handleApiaryChange = (value: string) => {
    if (value === NO_APIARY) {
      patch({ apiaryId: NO_APIARY });
      return;
    }
    const apiary = apiaries?.find(a => a.id === value);
    if (
      apiary &&
      typeof apiary.latitude === 'number' &&
      typeof apiary.longitude === 'number'
    ) {
      patch({
        apiaryId: value,
        name: apiary.name,
        position: { lat: apiary.latitude, lng: apiary.longitude },
      });
    } else {
      patch({ apiaryId: value, name: form.name || apiary?.name || '' });
    }
  };

  const handleGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error(t('detail.transhumance.gpsUnsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      result => {
        setLocating(false);
        patch({
          position: {
            lat: result.coords.latitude,
            lng: result.coords.longitude,
          },
        });
      },
      err => {
        setLocating(false);
        if (err.code === 1) toast.error(t('detail.transhumance.gpsDenied'));
        else if (err.code === 2)
          toast.error(t('detail.transhumance.gpsUnavailable'));
        else if (err.code === 3)
          toast.error(t('detail.transhumance.gpsTimeout'));
        else toast.error(t('detail.transhumance.gpsError'));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError(t('detail.transhumance.nameRequired'));
      return;
    }
    if (!form.position) {
      setError(t('detail.transhumance.pointRequired'));
      return;
    }
    if (!form.arrivedAt) {
      setError(t('detail.transhumance.datesInvalid'));
      return;
    }
    if (form.departedAt && form.departedAt < form.arrivedAt) {
      setError(t('detail.transhumance.datesInvalid'));
      return;
    }
    setError(null);

    const payload = {
      apiaryId: form.apiaryId === NO_APIARY ? null : form.apiaryId,
      locationName: name,
      latitude: form.position.lat,
      longitude: form.position.lng,
      arrivedAt: toIso(form.arrivedAt),
      departedAt: form.departedAt ? toIso(form.departedAt) : null,
      notes: form.notes.trim() ? form.notes.trim() : null,
    };

    try {
      if (editing) {
        await updateMutation.mutateAsync({
          transhumanceId: editing.id,
          data: payload,
        });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch {
      setError(t('detail.transhumance.saveError'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? t('detail.transhumance.edit')
              : t('detail.transhumance.add')}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>{t('detail.transhumance.apiaryLabel')}</Label>
            <Select value={form.apiaryId} onValueChange={handleApiaryChange}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_APIARY}>
                  {t('detail.transhumance.apiaryNone')}
                </SelectItem>
                {(apiaries ?? []).map(apiary => (
                  <SelectItem key={apiary.id} value={apiary.id}>
                    {apiary.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transhumance-name">
              {t('detail.transhumance.nameLabel')}
            </Label>
            <Input
              id="transhumance-name"
              value={form.name}
              placeholder={t('detail.transhumance.namePlaceholder')}
              onChange={e => patch({ name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {t('detail.transhumance.mapHelp')}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleGps}
                disabled={locating}
              >
                {locating ? (
                  <Loader2 className="mr-1 size-4 animate-spin" />
                ) : (
                  <LocateFixed className="mr-1 size-4" />
                )}
                {t('detail.transhumance.useGps')}
              </Button>
            </div>
            {open && typeof window !== 'undefined' && (
              <Suspense fallback={null}>
                <TranshumancePickerMap
                  position={form.position}
                  onPick={(lat, lng) => patch({ position: { lat, lng } })}
                />
              </Suspense>
            )}
            {form.position && (
              <p className="text-xs text-muted-foreground">
                {t('detail.transhumance.coordinates', {
                  lat: form.position.lat.toFixed(5),
                  lng: form.position.lng.toFixed(5),
                })}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="transhumance-arrived">
                {t('detail.transhumance.arrivedAt')}
              </Label>
              <Input
                id="transhumance-arrived"
                type="date"
                value={form.arrivedAt}
                onChange={e => patch({ arrivedAt: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="transhumance-departed">
                {t('detail.transhumance.departedAt')}
              </Label>
              <Input
                id="transhumance-departed"
                type="date"
                value={form.departedAt}
                onChange={e => patch({ departedAt: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transhumance-notes">
              {t('detail.transhumance.notes')}
            </Label>
            <Textarea
              id="transhumance-notes"
              rows={3}
              value={form.notes}
              onChange={e => patch({ notes: e.target.value })}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('detail.transhumance.cancel')}
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-1 size-4 animate-spin" />}
              {t('detail.transhumance.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

type TranshumanceTabProps = {
  hiveId: string;
  apiaryId?: string;
};

export const TranshumanceTab = ({ hiveId, apiaryId }: TranshumanceTabProps) => {
  const { t, i18n } = useTranslation('hive');
  const { data: items, isLoading } = useHiveTranshumances(hiveId, apiaryId);
  const deleteMutation = useDeleteHiveTranshumance(hiveId, apiaryId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<HiveTranshumance | null>(null);
  const [mounted, setMounted] = useState(false);

  // Leaflet needs `window`: only render maps on the client.
  useEffect(() => setMounted(true), []);

  const list = items ?? [];
  const currentId = [...list]
    .filter(item => !item.departedAt)
    .sort(
      (a, b) =>
        new Date(b.arrivedAt).getTime() - new Date(a.arrivedAt).getTime(),
    )[0]?.id;
  const newestFirst = [...list].reverse();

  const formatDate = (value: string | Date) =>
    new Date(value).toLocaleDateString(
      i18n.language?.startsWith('fr') ? 'fr-FR' : undefined,
      { day: 'numeric', month: 'long', year: 'numeric' },
    );

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (item: HiveTranshumance) => {
    setEditing(item);
    setDialogOpen(true);
  };
  const handleDelete = (item: HiveTranshumance) => {
    if (!globalThis.confirm(t('detail.transhumance.deleteConfirm'))) return;
    deleteMutation.mutate(item.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Route className="size-5" />
          {t('detail.transhumance.mapTitle')}
        </h2>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1 size-4" />
          {t('detail.transhumance.add')}
        </Button>
      </div>

      {mounted && (
        <Suspense fallback={null}>
          <TranshumanceMap
            items={list}
            currentId={currentId}
            formatDate={formatDate}
            currentLabel={t('detail.transhumance.current')}
            openInMapsLabel={t('detail.transhumance.openInMaps')}
            ongoingLabel={t('detail.transhumance.ongoing')}
          />
        </Suspense>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="size-4" />
            {t('detail.transhumance.historyTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex h-24 items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : newestFirst.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              {t('detail.transhumance.empty')}
            </p>
          ) : (
            <ul className="space-y-3">
              {newestFirst.map(item => {
                const step = list.findIndex(i => i.id === item.id) + 1;
                const isCurrent = item.id === currentId;
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-[#0B0B0B] text-xs font-bold"
                          style={{
                            backgroundColor: isCurrent ? '#F5C518' : '#6b7280',
                            color: isCurrent ? '#0B0B0B' : '#ffffff',
                          }}
                        >
                          {step}
                        </span>
                        <span className="font-medium">{item.locationName}</span>
                        {isCurrent && (
                          <Badge>{t('detail.transhumance.current')}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {t('detail.transhumance.from', {
                          date: formatDate(item.arrivedAt),
                        })}{' '}
                        {item.departedAt
                          ? t('detail.transhumance.until', {
                              date: formatDate(item.departedAt),
                            })
                          : `(${t('detail.transhumance.ongoing')})`}
                      </p>
                      {item.notes && (
                        <p className="text-sm whitespace-pre-line">
                          {item.notes}
                        </p>
                      )}
                      <a
                        href={googleMapsUrl(item.latitude, item.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm underline"
                      >
                        <Route className="size-3" />
                        {t('detail.transhumance.route')}
                      </a>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(item)}
                        aria-label={t('detail.transhumance.edit')}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(item)}
                        disabled={deleteMutation.isPending}
                        aria-label={t('detail.transhumance.delete')}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <TranshumanceDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        hiveId={hiveId}
        apiaryId={apiaryId}
        editing={editing}
      />
    </div>
  );
};
