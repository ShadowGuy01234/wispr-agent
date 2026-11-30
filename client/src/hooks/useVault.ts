import { useCallback, useEffect, useMemo, useState } from "react";
import { DEFAULT_PASSENGER_VAULT, maskDisabilityId } from "@shared/fareRules";
import type {
  BookingSlots,
  IrctcScreen,
  LocalPassengerVault,
  SafeProfileContext
} from "@shared/types";

const VAULT_KEY = "saarthi_passenger_vault_v1";
const DRAFT_KEY = "saarthi_saved_draft_v1";

export interface SavedDraft {
  slots: BookingSlots;
  currentScreen: IrctcScreen;
  timestamp: number;
}

function loadVault(): LocalPassengerVault {
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalPassengerVault;
    }
  } catch {
    // ignore storage errors
  }
  try {
    localStorage.setItem(VAULT_KEY, JSON.stringify(DEFAULT_PASSENGER_VAULT));
  } catch {
    // ignore
  }
  return DEFAULT_PASSENGER_VAULT;
}

function loadDraft(): SavedDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      return JSON.parse(raw) as SavedDraft;
    }
  } catch {
    // ignore
  }
  return null;
}

export function useVault() {
  const [vault, setVault] = useState<LocalPassengerVault>(() => loadVault());
  const [savedDraft, setSavedDraft] = useState<SavedDraft | null>(() => loadDraft());

  useEffect(() => {
    try {
      localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
    } catch {
      // ignore
    }
  }, [vault]);

  const safeProfile: SafeProfileContext = useMemo(() => {
    const { last4 } = maskDisabilityId(vault.railwayDisabilityId);
    return {
      passengerName: vault.passengerName,
      hasDisabilityId: Boolean(vault.railwayDisabilityId),
      maskedDisabilityLast4: last4,
      savedCompanions: vault.companions.map((c) => c.name)
    };
  }, [vault]);

  const saveDraft = useCallback((slots: BookingSlots, currentScreen: IrctcScreen) => {
    const draft: SavedDraft = {
      slots,
      currentScreen,
      timestamp: Date.now()
    };
    setSavedDraft(draft);
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, []);

  const clearDraft = useCallback(() => {
    setSavedDraft(null);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  }, []);

  const resetVaultDefaults = useCallback(() => {
    setVault(DEFAULT_PASSENGER_VAULT);
  }, []);

  return {
    vault,
    setVault,
    safeProfile,
    savedDraft,
    saveDraft,
    clearDraft,
    resetVaultDefaults
  };
}
