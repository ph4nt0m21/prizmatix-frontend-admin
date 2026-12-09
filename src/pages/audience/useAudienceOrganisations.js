import { useCallback, useEffect, useState } from "react";
import { GetPlatformAudienceOrganizationsAPI } from "../../services/allApis";
import { errorMessage } from "./audienceUtil";

/** Loads the platform's organisations with their audience counts (also used for organisation pickers). */
const useAudienceOrganisations = () => {
  const [organisations, setOrganisations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await GetPlatformAudienceOrganizationsAPI();
      const list = Array.isArray(res.data) ? res.data : [];
      setOrganisations([...list].sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""))));
    } catch (err) {
      setError(errorMessage(err, "Could not load organisations."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { organisations, isLoading, error, reload: load };
};

export default useAudienceOrganisations;
