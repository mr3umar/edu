export function setTimeToAnchor(date: Date, anchor: Date): Date {
      
        const result = new Date(date);
        result.setUTCHours(
          anchor.getUTCHours(),
          anchor.getUTCMinutes(),
          anchor.getUTCSeconds(),
          anchor.getUTCMilliseconds()
        );
      
        return result;
      }