import { useEffect, useState } from "react";
import {
  getDealershipSettings,
  getDefaultDealershipSettings,
} from "../lib/siteSettingsApi";

export function useDocumentationFee(): number {
  const [fee, setFee] = useState(getDefaultDealershipSettings().documentationFee);

  useEffect(() => {
    let cancelled = false;
    getDealershipSettings()
      .then((settings) => {
        if (!cancelled) setFee(settings.documentationFee);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return fee;
}
