import { useEffect } from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { HiveTranshumance } from 'shared-schemas';

export const DEFAULT_MAP_CENTER: [number, number] = [-21.1151, 55.5364];
export const DEFAULT_MAP_ZOOM = 10;

const HONEY = '#F5C518';
const BLACK = '#0B0B0B';

export const googleMapsUrl = (lat: number, lng: number) =>
  `https://www.google.com/maps?q=${lat},${lng}`;

const numberedIcon = (label: string, current: boolean) =>
  L.divIcon({
    className: '',
    html: `<div style="width:30px;height:30px;border-radius:9999px;border:2px solid ${BLACK};background:${
      current ? HONEY : '#6b7280'
    };color:${
      current ? BLACK : '#ffffff'
    };display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;box-shadow:0 1px 4px rgba(0,0,0,0.4);">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -15],
  });

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="width:22px;height:22px;border-radius:9999px;border:2px solid ${BLACK};background:${HONEY};box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const FitBounds = ({ points }: { points: [number, number][] }) => {
  const map = useMap();
  const key = points.map(p => `${p[0]},${p[1]}`).join('|');
  useEffect(() => {
    const pts: [number, number][] = key
      ? key.split('|').map(pair => {
          const [lat, lng] = pair.split(',');
          return [Number(lat), Number(lng)];
        })
      : [];
    if (pts.length === 0) return;
    if (pts.length === 1) {
      map.setView(pts[0], 11);
      return;
    }
    map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 13 });
  }, [map, key]);
  return null;
};

type TranshumanceMapProps = {
  items: HiveTranshumance[];
  currentId?: string;
  formatDate: (value: string | Date) => string;
  currentLabel: string;
  openInMapsLabel: string;
  ongoingLabel: string;
};

export const TranshumanceMap = ({
  items,
  currentId,
  formatDate,
  currentLabel,
  openInMapsLabel,
  ongoingLabel,
}: TranshumanceMapProps) => {
  const points = items.map(
    item => [item.latitude, item.longitude] as [number, number],
  );
  return (
    <div className="isolate h-72 w-full overflow-hidden rounded-md border sm:h-96">
      <MapContainer
        className="h-full w-full"
        center={points[0] ?? DEFAULT_MAP_CENTER}
        zoom={points.length > 0 ? 10 : DEFAULT_MAP_ZOOM}
      >
        <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
        <FitBounds points={points} />
        {points.length > 1 && (
          <Polyline
            positions={points}
            pathOptions={{ color: BLACK, weight: 3, dashArray: '6 8' }}
          />
        )}
        {items.map((item, index) => {
          const isCurrent = item.id === currentId;
          return (
            <Marker
              key={item.id}
              position={[item.latitude, item.longitude]}
              icon={numberedIcon(String(index + 1), isCurrent)}
            >
              <Popup>
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">
                    {index + 1}. {item.locationName}
                    {isCurrent ? ` (${currentLabel})` : ''}
                  </p>
                  <p>
                    {formatDate(item.arrivedAt)} →{' '}
                    {item.departedAt
                      ? formatDate(item.departedAt)
                      : ongoingLabel}
                  </p>
                  {item.notes && <p>{item.notes}</p>}
                  <a
                    href={googleMapsUrl(item.latitude, item.longitude)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    {openInMapsLabel}
                  </a>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

type PickerEventsProps = {
  position: { lat: number; lng: number } | null;
  onPick: (lat: number, lng: number) => void;
};

const PickerEvents = ({ position, onPick }: PickerEventsProps) => {
  const map = useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  const lat = position?.lat;
  const lng = position?.lng;

  // The picker lives in an animated dialog: re-measure once it is visible.
  useEffect(() => {
    const timeout = setTimeout(() => map.invalidateSize(), 250);
    return () => clearTimeout(timeout);
  }, [map]);

  useEffect(() => {
    if (lat !== undefined && lng !== undefined) {
      map.setView([lat, lng], Math.max(map.getZoom(), 11));
    }
  }, [map, lat, lng]);

  return lat !== undefined && lng !== undefined ? (
    <Marker position={[lat, lng]} icon={pinIcon} />
  ) : null;
};

type TranshumancePickerMapProps = PickerEventsProps;

export const TranshumancePickerMap = ({
  position,
  onPick,
}: TranshumancePickerMapProps) => (
  <div className="isolate h-56 w-full overflow-hidden rounded-md border">
    <MapContainer
      className="h-full w-full"
      center={position ? [position.lat, position.lng] : DEFAULT_MAP_CENTER}
      zoom={position ? 11 : DEFAULT_MAP_ZOOM}
    >
      <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
      <PickerEvents position={position} onPick={onPick} />
    </MapContainer>
  </div>
);
