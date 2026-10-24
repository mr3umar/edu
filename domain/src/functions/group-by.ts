
export const groupBy = <T, KT>(items: T[], getKey: (item: T) => string) => {

    const group = items.reduce((group: {[key: string]: T[]}, item) => {
        const key = getKey(item);
        group[key] = group[key] ?? [];
        group[key].push(item);
        return group;
      }, {});

        return group
}