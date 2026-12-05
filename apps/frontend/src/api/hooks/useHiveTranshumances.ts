import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CreateHiveTranshumance,
  HiveTranshumance,
  UpdateHiveTranshumance,
} from 'shared-schemas';
import { apiClient } from '../client';
import { logApiError } from '../errorLogger';
import { apiaryHeaderConfig } from './useHives';

export const HIVE_TRANSHUMANCE_KEYS = {
  all: ['hive-transhumances'] as const,
  list: (hiveId: string) =>
    [...HIVE_TRANSHUMANCE_KEYS.all, 'list', hiveId] as const,
};

export const useHiveTranshumances = (hiveId?: string, apiaryId?: string) => {
  return useQuery<HiveTranshumance[]>({
    queryKey: HIVE_TRANSHUMANCE_KEYS.list(hiveId ?? ''),
    queryFn: async () => {
      try {
        const response = await apiClient.get<HiveTranshumance[]>(
          `/api/hives/${hiveId}/transhumances`,
          apiaryHeaderConfig(apiaryId),
        );
        return response.data;
      } catch (error) {
        logApiError(error, `/api/hives/${hiveId}/transhumances`, 'GET');
        throw error;
      }
    },
    enabled: !!hiveId,
  });
};

export const useCreateHiveTranshumance = (hiveId: string, apiaryId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateHiveTranshumance) => {
      const response = await apiClient.post<HiveTranshumance>(
        `/api/hives/${hiveId}/transhumances`,
        data,
        apiaryHeaderConfig(apiaryId),
      );
      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: HIVE_TRANSHUMANCE_KEYS.list(hiveId),
      });
    },
    onError: error => {
      logApiError(error, `/api/hives/${hiveId}/transhumances`, 'POST');
    },
  });
};

export const useUpdateHiveTranshumance = (hiveId: string, apiaryId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      transhumanceId,
      data,
    }: {
      transhumanceId: string;
      data: UpdateHiveTranshumance;
    }) => {
      const response = await apiClient.patch<HiveTranshumance>(
        `/api/hives/${hiveId}/transhumances/${transhumanceId}`,
        data,
        apiaryHeaderConfig(apiaryId),
      );
      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: HIVE_TRANSHUMANCE_KEYS.list(hiveId),
      });
    },
    onError: error => {
      logApiError(error, `/api/hives/${hiveId}/transhumances/:id`, 'PATCH');
    },
  });
};

export const useDeleteHiveTranshumance = (hiveId: string, apiaryId?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (transhumanceId: string) => {
      const response = await apiClient.delete<{ success: true }>(
        `/api/hives/${hiveId}/transhumances/${transhumanceId}`,
        apiaryHeaderConfig(apiaryId),
      );
      return response.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: HIVE_TRANSHUMANCE_KEYS.list(hiveId),
      });
    },
    onError: error => {
      logApiError(error, `/api/hives/${hiveId}/transhumances/:id`, 'DELETE');
    },
  });
};
