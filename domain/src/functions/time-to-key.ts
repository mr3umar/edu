export function timeToUsageKey(date: Date): string {
        return date.toISOString()
          .replace(/[-:.]/g, "")
          .replace("T", "_")
          .replace("Z", "");
      }

      export function usageKeyToTime(key: string): Date {
        const iso = key
            .replace("_", "T")
            .replace(
                /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})$/,
                "$1-$2-$3T$4:$5:$6.$7Z"
            );
    
        const date = new Date(iso);
    
        if (Number.isNaN(date.getTime())) {
            throw new Error(`Invalid usage key: ${key}`);
        }
    
        return date;
    }