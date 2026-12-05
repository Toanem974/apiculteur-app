import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';

import { WeatherForecast } from '@/components/weather';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ActionSidebarContainer } from './action-sidebar-section';

interface WeatherForecastSectionProps {
  apiaryId?: string;
  coordinates?: { lat: number; lng: number };
  useCurrentLocation?: boolean;
  locationLabel?: string;
  compact?: boolean;
  titleKey?: string;
}

type GeoStatus = 'idle' | 'loading' | 'success' | 'denied' | 'unavailable' | 'error';

export const WeatherForecastSection: React.FC<WeatherForecastSectionProps> = ({
  apiaryId,
  coordinates,
  useCurrentLocation = false,
  locationLabel,
  compact = false,
  titleKey = 'common:weather.weatherForecast',
}) => {
  const { t } = useTranslation();
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [geoStatus, setGeoStatus] = useState<GeoStatus>('idle');

  const isGpsMode = useCurrentLocation && !apiaryId;

  const requestLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoStatus('unavailable');
      return;
    }

    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      position => {
        setGeoCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setGeoStatus('success');
      },
      error => {
        if (error.code === error.PERMISSION_DENIED) {
          setGeoStatus('denied');
        } else {
          setGeoStatus('error');
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 5 * 60 * 1000,
      },
    );
  }, []);

  useEffect(() => {
    if (isGpsMode && geoStatus === 'idle') {
      requestLocation();
    }
  }, [isGpsMode, geoStatus, requestLocation]);

  if (!apiaryId && !coordinates && !useCurrentLocation) return null;

  const displayLabel = isGpsMode ? (locationLabel ?? 'Ma position') : locationLabel;

  return (
    <ActionSidebarContainer>
      <div className="px-3 py-3">
        <div className="flex items-center justify-between gap-2 mb-2 px-2">
          <h3 className="font-overline text-stone-500 dark:text-stone-400">
            {t(titleKey)}
          </h3>
          {displayLabel && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground min-w-0">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{displayLabel}</span>
            </span>
          )}
        </div>

        {isGpsMode ? (
          geoStatus === 'success' && geoCoords ? (
            <WeatherForecast coordinates={geoCoords} compact={compact} />
          ) : geoStatus === 'loading' || geoStatus === 'idle' ? (
            <div className="p-4 space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="px-2 py-3 space-y-2.5 text-sm text-muted-foreground">
              <p className="text-xs leading-relaxed">
                {geoStatus === 'unavailable'
                  ? 'La géolocalisation n’est pas disponible sur cet appareil.'
                  : 'Position non partagée. Activez la géolocalisation pour afficher la météo locale.'}
              </p>
              {geoStatus !== 'unavailable' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={requestLocation}
                  className="w-full gap-1.5"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Activer ma position
                </Button>
              )}
            </div>
          )
        ) : (
          <WeatherForecast
            apiaryId={apiaryId}
            coordinates={coordinates}
            compact={compact}
          />
        )}
      </div>
    </ActionSidebarContainer>
  );
};
