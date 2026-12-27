'use client';

import { useMemo, useSyncExternalStore } from 'react';
import {
  gregorianToEthiopian,
  type EthiopianDate,
} from '@/lib/ethiopian-calendar';

const noopSubscribe = () => () => {};

function getClientDateKey(): string {
  const et = gregorianToEthiopian(new Date());
  return `${et.year}-${et.month}-${et.day}`;
}

function getServerDateKey(): string {
  return '';
}

export function useClientEthiopianToday(): EthiopianDate | null {
  const key = useSyncExternalStore(
    noopSubscribe,
    getClientDateKey,
    getServerDateKey
  );

  return useMemo(() => {
    if (!key) return null;
    const [year, month, day] = key.split('-').map(Number);
    return { year, month, day };
  }, [key]);
}
